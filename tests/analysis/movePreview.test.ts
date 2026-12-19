import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';
import type { ChessBoard } from '@/lib/types';
import { useMovePreview } from '@/modules/analysis/preview/hooks/useMovePreview';

import { actSync, renderHook } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';
import { stubGlobal, stubProperty } from '@tests/support/globals';

import {
  eventAt,
  FakeElement,
  type Rect,
  rect,
  trackListeners
} from './engineSessionSetup';

describe('useMovePreview', () => {
  const emptyBoard = (): ChessBoard =>
    Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => ''));
  const move = (text: string): PreviewMove => ({
    text,
    board: emptyBoard()
  });
  const solutions = (): SolutionLine[] => [
    {
      id: 1,
      key: 'k1',
      moves: [move('Qa1'), move('Qb2')],
      variations: [{ id: 7, text: 'Kc3', moves: [move('Kc3')] }]
    }
  ];

  interface Scene {
    ratio: number;
    innerHeight: number;
    scrollY: number;
    scrollHeight: number;
    row: Rect;
    panel: Rect;
    move: Rect;
    connected: boolean;
  }

  const defaults = (): Scene => ({
    ratio: 1,
    innerHeight: 900,
    scrollY: 0,
    scrollHeight: 900,
    row: rect(0, 80, 400, 20),
    panel: rect(0, 0, 400, 900),
    move: rect(50, 80),
    connected: true
  });

  function setup(t: TestContext, patch: Partial<Scene> = {}) {
    const scene = { ...defaults(), ...patch };
    stubGlobal('Element', FakeElement);
    stubGlobal('document', {
      documentElement: {
        get scrollHeight() {
          return scene.scrollHeight;
        }
      }
    });
    stubProperty(win, 'devicePixelRatio', scene.ratio);
    stubProperty(win, 'innerHeight', scene.innerHeight);
    stubProperty(win, 'scrollY', scene.scrollY);
    const scrolls: unknown[][] = [];
    stubProperty(win, 'scrollBy', (...args: unknown[]) => scrolls.push(args));
    const frames: Array<() => void> = [];
    stubGlobal('requestAnimationFrame', (callback: () => void) =>
      frames.push(callback)
    );
    const element = Object.defineProperty(
      Object.assign(new FakeElement(), {
        getBoundingClientRect: () => scene.move,
        closest: (selector: string) => {
          if (selector === '[data-solution-row]')
            return { getBoundingClientRect: () => scene.row };
          if (selector === '[data-analysis-panel]')
            return { getBoundingClientRect: () => scene.panel };
          throw new Error(selector);
        }
      }),
      'isConnected',
      { get: () => scene.connected }
    ) as unknown as HTMLElement;
    const flushFrame = () => {
      const batch = frames.splice(0);
      actSync(() => batch.forEach((frame) => frame()));
    };
    return {
      scene,
      element,
      scrolls,
      flushFrame,
      listeners: trackListeners(t, win)
    };
  }

  const inContainer = (child: unknown) => ({
    current: {
      contains: (node: unknown) => node === child
    } as unknown as HTMLElement
  });

  interface Props {
    active: boolean;
    lines: SolutionLine[];
  }

  function mountPreview(
    container: ReturnType<typeof inContainer>,
    lines = solutions()
  ) {
    return renderHook(
      (p: Props) => useMovePreview(p.active, p.lines, container),
      { active: true, lines }
    );
  }

  const LOCATION = { solutionId: 1, moveIndex: 1 };
  const awayFromMoves = () =>
    Object.assign(new FakeElement(), { closest: () => null });

  test('shows nothing until a move is hovered', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    assert.equal(s.listeners(), 0);
    hook.unmount();
  });

  test('places the preview below the row, aligned with the hovered move', (t) => {
    const s = setup(t);
    const lines = solutions();
    const hook = mountPreview(inContainer(null), lines);
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.hoveredMove, lines[0]?.moves[1]);
    assert.deepEqual(hook.current.placement, { size: 224, left: 50, top: 106 });
    hook.unmount();
  });

  test('finds moves inside variations', (t) => {
    const s = setup(t);
    const lines = solutions();
    const hook = mountPreview(inContainer(null), lines);
    actSync(() =>
      hook.current.show(
        { solutionId: 1, variationId: 7, moveIndex: 0 },
        s.element,
        'focus'
      )
    );
    assert.equal(hook.current.hoveredMove, lines[0]?.variations[0]?.moves[0]);
    hook.unmount();
  });

  test('keeps the preview inside the analysis panel horizontally', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    s.scene.move = rect(300, 80);
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.placement?.left, 170);
    s.scene.move = rect(-20, 80);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement?.left, 6);
    hook.unmount();
  });

  test('shrinks to the panel width in whole 8 px steps', (t) => {
    const s = setup(t, { panel: rect(0, 0, 105, 900) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, { size: 88, left: 11, top: 106 });
    hook.unmount();
  });

  test('rounds placement to device pixels', (t) => {
    const s = setup(t, { ratio: 2, row: rect(0, 80.3, 400, 20) });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(hook.current.placement, {
      size: 224,
      left: 50,
      top: 106.5
    });
    hook.unmount();
  });

  test('hides when there is no room left below the row', (t) => {
    const s = setup(t, { innerHeight: 112, scrollHeight: 112 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('scrolls the page for more room and places the preview after two frames', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(s.scrolls, [[0, 40]]);
    assert.equal(hook.current.placement, null);
    s.flushFrame();
    assert.equal(hook.current.placement, null);
    s.flushFrame();
    assert.deepEqual(hook.current.placement, { size: 88, left: 50, top: 106 });
    assert.deepEqual(s.scrolls, [[0, 40]]);
    hook.unmount();
  });

  test('limits the automatic scroll to the remaining page height', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 215 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    assert.deepEqual(s.scrolls, [[0, 15]]);
    hook.unmount();
  });

  test('a pointer preview is dismissed when the pointer leaves the moves', (t) => {
    const s = setup(t);
    const hovered = new FakeElement();
    const hook = mountPreview(inContainer(hovered));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    const over = Object.assign(new FakeElement(), {
      closest: (selector: string) => {
        if (selector !== '[data-preview-move]') throw new Error(selector);
        return hovered;
      }
    });
    actSync(() => win.dispatchEvent(eventAt('pointermove', over)));
    assert.notEqual(hook.current.hoveredMove, undefined);
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('a pointer over a move outside the history container dismisses the preview', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(new FakeElement()));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    const foreign = Object.assign(new FakeElement(), {
      closest: () => new FakeElement()
    });
    actSync(() => win.dispatchEvent(eventAt('pointermove', foreign)));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a pointer moving over a non-element target dismisses the preview', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', win)));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('pointer movement is ignored while the page scrolls to make room', (t) => {
    const s = setup(t, { innerHeight: 200, scrollHeight: 1000 });
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.notEqual(hook.current.hoveredMove, undefined);
    s.flushFrame();
    s.flushFrame();
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.equal(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a keyboard-focus preview ignores pointer movement', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => win.dispatchEvent(eventAt('pointermove', awayFromMoves())));
    assert.notEqual(hook.current.hoveredMove, undefined);
    hook.unmount();
  });

  test('a pointer preview listens for pointer movement until it is hidden', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    assert.equal(s.listeners(), 3);
    actSync(() => hook.current.hide());
    assert.equal(s.listeners(), 0);
    actSync(() => hook.current.show(LOCATION, s.element, 'pointer'));
    hook.unmount();
    assert.equal(s.listeners(), 0);
  });

  test('hide clears the preview and removes the placement listeners', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    actSync(() => hook.current.hide());
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement, null);
    assert.equal(s.listeners(), 0);
    hook.unmount();
  });

  test('re-places on scroll and resize and removes both listeners on unmount', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    s.scene.row = rect(0, 180, 400, 20);
    actSync(() => win.dispatchEvent(new Event('scroll')));
    assert.equal(hook.current.placement?.top, 206);
    s.scene.row = rect(0, 280, 400, 20);
    actSync(() => win.dispatchEvent(new Event('resize')));
    assert.equal(hook.current.placement?.top, 306);
    hook.unmount();
    assert.equal(s.listeners(), 0);
  });

  test('stays shown when the solutions refresh but the hovered move still exists', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    const refreshed = solutions();
    hook.rerender({ active: true, lines: refreshed });
    assert.equal(hook.current.hoveredMove, refreshed[0]?.moves[1]);
    assert.deepEqual(hook.current.placement, { size: 224, left: 50, top: 106 });
    hook.unmount();
  });

  test('hides when the hovered move disappears from the solutions', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    hook.rerender({ active: true, lines: [] });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('hides when the anchor element left the document', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    s.scene.connected = false;
    hook.rerender({ active: true, lines: solutions() });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });

  test('hides when analysis becomes inactive', (t) => {
    const s = setup(t);
    const hook = mountPreview(inContainer(null));
    actSync(() => hook.current.show(LOCATION, s.element, 'focus'));
    hook.rerender({ active: false, lines: solutions() });
    assert.equal(hook.current.hoveredMove, undefined);
    assert.equal(hook.current.placement, null);
    hook.unmount();
  });
});
