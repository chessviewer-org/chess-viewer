import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import { useMoveMenuPosition } from '@/modules/analysis/tree/view/hooks/useMoveMenuPosition';

import { renderHook } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';
import { stubGlobal, stubProperty } from '@tests/support/globals';

import {
  emitterDocument,
  eventAt,
  FakeNode,
  type Rect,
  rect,
  trackListeners
} from './engineSessionSetup';

describe('useMoveMenuPosition', () => {
  const VIEWPORT = { clientHeight: 800, clientWidth: 1000 };

  function setup(
    t: TestContext,
    options: {
      move?: Rect;
      region?: Rect | null;
      menuWidth?: number;
      menuHeight?: number;
      connected?: boolean;
      items?: number;
    } = {}
  ) {
    stubGlobal('Node', FakeNode);
    const doc = emitterDocument({ documentElement: VIEWPORT });
    stubGlobal('document', doc);
    const scrolls: unknown[] = [];
    stubProperty(win, 'scrollBy', (arg: unknown) => scrolls.push(arg));
    const closed: string[] = [];
    const geometry = {
      move: options.move ?? rect(100, 100),
      region: options.region === undefined ? null : options.region
    };
    const trigger = {
      get isConnected() {
        return options.connected ?? true;
      },
      getBoundingClientRect: () => geometry.move,
      closest: (selector: string) => {
        if (selector !== '[data-analysis-scroll]') throw new Error(selector);
        return geometry.region
          ? { getBoundingClientRect: () => geometry.region }
          : null;
      }
    } as unknown as HTMLElement;
    const style: { left?: string; top?: string; maxHeight?: string } = {};
    const items = Array.from({ length: options.items ?? 2 }, () => {
      const item = {
        closest: () => menu,
        focus: () => {
          doc.activeElement = item;
        }
      };
      return item;
    });
    const menu = Object.assign(new FakeNode(), {
      style,
      offsetHeight: options.menuHeight ?? 100,
      getBoundingClientRect: () => ({ width: options.menuWidth ?? 150 }),
      contains: (node: unknown) => node === menu,
      querySelectorAll: () => items
    });
    const onClose = () => closed.push('closed');
    const listeners = trackListeners(t, win);
    const hook = renderHook(() =>
      useMoveMenuPosition(
        { current: menu as unknown as HTMLDivElement },
        trigger,
        onClose
      )
    );
    return {
      hook,
      menu,
      style,
      closed,
      scrolls,
      geometry,
      doc,
      items,
      listeners
    };
  }

  test('places the menu under the trigger and focuses its first item', (t) => {
    const s = setup(t);
    assert.deepEqual(s.style, {
      left: '100px',
      top: '124px',
      maxHeight: '668px'
    });
    assert.equal(s.doc.activeElement, s.items[0]);
    assert.deepEqual(s.scrolls, []);
    assert.deepEqual(s.closed, []);
    s.hook.unmount();
  });

  test('clamps the menu inside the left and right viewport edges', (t) => {
    const right = setup(t, { move: rect(950, 100) });
    assert.equal(right.style.left, '842px');
    right.hook.unmount();
    const left = setup(t, { move: rect(-50, 100) });
    assert.equal(left.style.left, '8px');
    left.hook.unmount();
  });

  test('opens above the trigger when the menu does not fit below it', (t) => {
    const s = setup(t, { move: rect(100, 680), menuHeight: 300 });
    assert.deepEqual(s.style, {
      left: '100px',
      top: '376px',
      maxHeight: '668px'
    });
    assert.deepEqual(s.scrolls, []);
    s.hook.unmount();
  });

  test('stays below when the menu fits and caps a tall menu to the room above', (t) => {
    const fits = setup(t, { move: rect(100, 100), menuHeight: 300 });
    assert.equal(fits.style.top, '124px');
    assert.equal(fits.style.maxHeight, '668px');
    fits.hook.unmount();
    const capped = setup(t, { move: rect(100, 700), menuHeight: 900 });
    assert.equal(capped.style.top, '8px');
    assert.equal(capped.style.maxHeight, '688px');
    capped.hook.unmount();
  });

  test('opens above when exactly zero room is left below the trigger', (t) => {
    const s = setup(t, { move: rect(100, 768) });
    assert.deepEqual(s.closed, []);
    assert.deepEqual(s.style, {
      left: '100px',
      top: '664px',
      maxHeight: '756px'
    });
    s.hook.unmount();
  });

  test('closes when the trigger is detached', (t) => {
    const s = setup(t, { connected: false });
    assert.deepEqual(s.closed, ['closed']);
    assert.deepEqual(s.style, {});
    s.hook.unmount();
  });

  test('closes when the trigger is scrolled out of its history region', (t) => {
    const below = setup(t, {
      move: rect(100, 500),
      region: rect(0, 0, 400, 500)
    });
    assert.deepEqual(below.closed, ['closed']);
    below.hook.unmount();
    const above = setup(t, {
      move: rect(100, -30),
      region: rect(0, 0, 400, 500)
    });
    assert.deepEqual(above.closed, ['closed']);
    above.hook.unmount();
    const inside = setup(t, {
      move: rect(100, 100),
      region: rect(0, 0, 400, 500)
    });
    assert.deepEqual(inside.closed, []);
    inside.hook.unmount();
  });

  test('a move that has just left the page closes the menu without focus', (t) => {
    const gone = setup(t, { move: rect(100, -20) });
    assert.deepEqual(gone.closed, ['closed']);
    assert.equal(gone.doc.activeElement, null);
    assert.equal(gone.listeners(), 0);
    gone.hook.unmount();
    for (const region of [null, rect(0, 0, 400, 500)]) {
      const left = setup(t, { move: rect(100, -19), region });
      assert.deepEqual(left.closed, []);
      assert.equal(left.doc.activeElement, left.items[0]);
      left.hook.unmount();
    }
  });

  test('follows the trigger when its own list scrolls', (t) => {
    const s = setup(t);
    s.geometry.move = rect(200, 300);
    win.dispatchEvent(eventAt('scroll', new FakeNode()));
    assert.equal(s.style.top, '324px');
    s.hook.unmount();
  });

  test('follows the trigger while the page scrolls but ignores scrolling inside the menu', (t) => {
    const s = setup(t);
    s.geometry.move = rect(200, 300);
    win.dispatchEvent(eventAt('scroll', s.menu));
    assert.equal(s.style.top, '124px');
    win.dispatchEvent(eventAt('scroll', win));
    assert.deepEqual(s.style, {
      left: '200px',
      top: '324px',
      maxHeight: '468px'
    });
    s.geometry.move = rect(200, 800);
    win.dispatchEvent(eventAt('scroll', win));
    assert.deepEqual(s.closed, ['closed']);
    s.hook.unmount();
  });

  test('stops following the page after unmount', (t) => {
    const s = setup(t);
    s.hook.unmount();
    assert.equal(s.listeners(), 0);
    s.geometry.move = rect(200, 300);
    win.dispatchEvent(eventAt('scroll', win));
    assert.equal(s.style.top, '124px');
  });
});
