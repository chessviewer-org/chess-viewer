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

  test('does not repeat the first fit while nothing has moved', async () => {
    let content = 430;
    const { panel } = panelOf(400, (fit) => content - fit);
    const h = renderHook(() => usePanelFit({ current: panel }, 'key'));
    await Promise.resolve();
    assert.equal(fit(panel), '30px');
    resized();
    assert.equal(frames.size, 0);
    content = 410;
    resized();
    assert.equal(frames.size, 1);
    for (const run of frames.values()) run();
    assert.equal(fit(panel), '10px');
    frames.clear();
    resized();
    assert.equal(frames.size, 1);
    h.unmount();
  });

  test('first fits what its parts became after they measured themselves', async () => {
    let content = 430;
    const { panel } = panelOf(400, (fit) => content - fit);
    queueMicrotask(() => (content = 450));
    const shown = renderHook(() => usePanelFit({ current: panel }, 'key'));
    assert.equal(fit(panel), '');
    await Promise.resolve();
    assert.equal(fit(panel), '50px');
    shown.unmount();
    renderHook(() => usePanelFit({ current: panel }, 'key')).unmount();
    await Promise.resolve();
    assert.equal(fit(panel), '');
  });

  test('follows the size of the panel and its parts once per frame', async () => {
    let content = 400;
    const { panel } = panelOf(400, (fit) => content - fit);
    const body = panel.appendChild(document.createElement('div'));
    body.className = String(styles.editorPanelBody);
    const part = body.appendChild(document.createElement('div'));
    const h = renderHook(() => usePanelFit({ current: panel }, 'key'));
    await Promise.resolve();
    assert.equal(observed[0], panel);
    assert.equal(observed[1], part);
    assert.equal(observed.length, 2);
    assert.equal(fit(panel), '0px');
    content = 420;
    resized();
    resized();
    assert.equal(frames.size, 1);
    for (const run of frames.values()) run();
    assert.equal(fit(panel), '20px');
    frames.clear();
    resized();
    h.unmount();
    assert.deepEqual([frames.size, disconnected, fit(panel)], [0, 1, '']);
  });
});
