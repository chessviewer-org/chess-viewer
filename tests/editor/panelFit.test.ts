import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { fitPanel, usePanelFit } from '@/modules/editor/hooks/usePanelFit';
import styles from '@/modules/editor/styles/chess-editor.module.scss';

import { renderHook } from '@tests/support/dom';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const fit = (panel: HTMLElement) => panel.style.getPropertyValue('--panel-fit');

function panelOf(height: number, content: (fit: number) => number) {
  const panel = document.createElement('div');
  let reads = 0;
  stubProperty(panel, 'clientHeight', height);
  Object.defineProperty(panel, 'scrollHeight', {
    get: () => {
      reads++;
      return content(parseFloat(fit(panel)));
    }
  });
  return { panel, reads: () => reads };
}

describe('fitting a panel to its board', () => {
  let resized: () => void;
  let observed: unknown[];
  let frames: Map<number, () => void>;
  let disconnected: number;

  beforeEach(() => {
    observed = [];
    frames = new Map();
    disconnected = 0;
    let id = 0;
    stubGlobal('getComputedStyle', () => ({ minHeight: 'auto' }));
    stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe(element: unknown) {
          observed.push(element);
        }
        disconnect() {
          disconnected++;
        }
      }
    );
    stubGlobal('requestAnimationFrame', (run: () => void) => {
      frames.set(++id, run);
      return id;
    });
    stubGlobal('cancelAnimationFrame', (frame: number) => frames.delete(frame));
  });
  afterEach(restoreStubs);

  test('takes away exactly what does not fit, in as many steps as it needs', () => {
    const { panel, reads } = panelOf(400, (fit) => 440 - fit / 2);
    panel.style.setProperty('--panel-fit', '300px');
    const total = fitPanel(panel);
    assert.equal(reads(), 6);
    assert.equal(total, 78.75);
    assert.equal(fit(panel), '78.75px');
  });

  test('ignores half a pixel and measures against the least height', () => {
    const near = panelOf(400, () => 400.5).panel;
    assert.equal(fitPanel(near), 0);
    assert.equal(fit(near), '0px');
    stubGlobal('getComputedStyle', () => ({ minHeight: '430px' }));
    assert.equal(fitPanel(panelOf(400, (fit) => 440 - fit).panel), 10);
  });

  const nextFrame = () => {
    const runs = [...frames.values()];
    frames.clear();
    for (const run of runs) run();
  };

  test('costs nothing before the first layout and settles in one frame when all fits', () => {
    const { panel, reads } = panelOf(400, () => 400);
    renderHook(() => usePanelFit({ current: panel }, 'key'));
    assert.equal(reads(), 0);
    resized();
    assert.deepEqual([reads(), fit(panel), frames.size], [2, '', 1]);
    nextFrame();
    resized();
    assert.deepEqual([reads(), fit(panel), frames.size], [3, '', 0]);
  });

  test('fits before the first paint and watches again a frame later', () => {
    const { panel } = panelOf(400, (fit) => 430 - (fit || 0));
    renderHook(() => usePanelFit({ current: panel }, 'key'));
    resized();
    assert.equal(fit(panel), '30px');
    assert.deepEqual([observed.length, disconnected], [1, 1]);
    nextFrame();
    assert.equal(observed.length, 2);
    resized();
    assert.equal(frames.size, 0);
    resized();
    assert.equal(frames.size, 1);
  });

  test('stops watching at every change, so one frame never reports it twice', () => {
    let content = 400;
    const { panel } = panelOf(400, (fit) => content - (fit || 0));
    renderHook(() => usePanelFit({ current: panel }, 'key'));
    resized();
    assert.deepEqual([observed.length, disconnected], [1, 1]);
    nextFrame();
    content = 430;
    resized();
    assert.deepEqual([observed.length, disconnected], [2, 2]);
    nextFrame();
    assert.deepEqual([observed.length, fit(panel)], [3, '30px']);
  });

  test('drops a fit that is left over from another layout', () => {
    const { panel } = panelOf(400, (fit) => 410 - (fit || 0));
    panel.style.setProperty('--panel-fit', '90px');
    renderHook(() => usePanelFit({ current: panel }, 'key'));
    resized();
    assert.equal(fit(panel), '10px');
  });

  test('fits again when something moved before it watched again', () => {
    let content = 430;
    const { panel } = panelOf(400, (fit) => content - (fit || 0));
    renderHook(() => usePanelFit({ current: panel }, 'key'));
    resized();
    content = 450;
    nextFrame();
    resized();
    nextFrame();
    assert.equal(fit(panel), '50px');
  });

  test('follows the size of the panel and its parts once per frame', () => {
    let content = 400;
    const { panel } = panelOf(400, (fit) => content - (fit || 0));
    const body = panel.appendChild(document.createElement('div'));
    body.className = String(styles.editorPanelBody);
    const part = body.appendChild(document.createElement('div'));
    const h = renderHook(() => usePanelFit({ current: panel }, 'key'));
    assert.deepEqual(observed, [panel, part]);
    resized();
    nextFrame();
    resized();
    assert.deepEqual([frames.size, disconnected], [0, 1]);
    content = 420;
    resized();
    assert.deepEqual([frames.size, disconnected, fit(panel)], [1, 2, '']);
    nextFrame();
    assert.equal(fit(panel), '20px');
    assert.deepEqual(observed, [panel, part, panel, part, panel, part]);
    resized();
    assert.equal(frames.size, 0);
    content = 430;
    resized();
    h.unmount();
    assert.deepEqual([frames.size, disconnected, fit(panel)], [0, 4, '']);
  });
});
