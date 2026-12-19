import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { RefObject } from 'react';

import { useBoardDrawing } from '@/modules/board/hooks/useBoardDrawing';

import { actSync, renderHook } from '@tests/support/dom';
import { FakeElement, fakeWindow, fire } from '@tests/support/editorEnv';

import { track } from './editorSetup';

describe('useBoardDrawing', () => {
  const mount = (flipped = false, withSize = true, arrowTool = false) => {
    const grid = new FakeElement();
    if (withSize) grid.rect = { left: 0, top: 0, width: 800, height: 800 };
    const ref = { current: grid } as unknown as RefObject<HTMLElement>;
    const handle = track(
      renderHook(
        (p: { flipped: boolean }) =>
          useBoardDrawing(ref, p.flipped, arrowTool ? 'arrow' : null),
        {
          flipped
        }
      )
    );
    const calls: string[] = [];
    const press = (props: Record<string, unknown>) => {
      const event = {
        button: 2,
        pointerId: 1,
        shiftKey: false,
        altKey: false,
        clientX: 150,
        clientY: 250,
        ...props,
        preventDefault: () => calls.push('default'),
        stopPropagation: () => calls.push('stop')
      };
      handle.current.handlers.onPointerDownCapture(
        event as unknown as Parameters<
          typeof handle.current.handlers.onPointerDownCapture
        >[0]
      );
    };
    const down = (props: Record<string, unknown>) =>
      actSync(() => press(props));
    const pointer = (
      type: string,
      clientX: number,
      clientY: number,
      buttons = 2
    ) =>
      actSync(() => {
        fire(fakeWindow, type, { pointerId: 1, clientX, clientY, buttons });
      });
    return { handle, press, down, pointer, calls, grid };
  };
  const listeners = () => [
    fakeWindow.listenerCount('pointermove'),
    fakeWindow.listenerCount('pointerup'),
    fakeWindow.listenerCount('pointercancel')
  ];

  test('right-drag draws a green arrow between squares', () => {
    const { handle, down, pointer, calls } = mount();
    down({});
    assert.deepStrictEqual(calls, ['default', 'stop']);
    assert.deepStrictEqual(handle.current.pending, {
      from: [2, 1],
      to: [2, 1],
      brush: 'green'
    });
    assert.deepStrictEqual(listeners(), [1, 1, 1]);
    pointer('pointermove', 650, 50);
    assert.deepStrictEqual(handle.current.pending, {
      from: [2, 1],
      to: [0, 6],
      brush: 'green'
    });
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green' }
    ]);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('modifier keys select the brush', () => {
    const expected: [Record<string, unknown>, string][] = [
      [{ button: 2 }, 'green'],
      [{ button: 2, shiftKey: true }, 'red'],
      [{ button: 2, ctrlKey: true }, 'red'],
      [{ button: 2, altKey: true }, 'blue'],
      [{ button: 2, metaKey: true }, 'blue'],
      [{ button: 2, shiftKey: true, altKey: true }, 'yellow'],
      [{ button: 2, ctrlKey: true, metaKey: true }, 'yellow'],
      [{ button: 0, shiftKey: true }, 'green'],
      [{ button: 0, altKey: true }, 'blue'],
      [{ button: 0, shiftKey: true, altKey: true }, 'blue']
    ];
    for (const [props, brush] of expected) {
      const { handle, down, pointer } = mount();
      down(props);
      assert.equal(handle.current.pending?.brush, brush);
      pointer('pointerup', 150, 250);
      assert.equal(handle.current.shapes[0]?.brush, brush);
    }
  });

  test('a circle is a shape whose ends are the same square', () => {
    const { handle, press } = mount();
    actSync(() => {
      press({});
      fire(fakeWindow, 'pointerup', {
        pointerId: 1,
        clientX: 160,
        clientY: 260
      });
    });
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [2, 1], brush: 'green' }
    ]);
    assert.equal(handle.current.pending, null);
  });

  test('drawing the same shape with the same brush erases it', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({});
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, []);
  });

  test('the same squares with a new brush replace the shape', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({ shiftKey: true });
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'red' }
    ]);
  });

  test('different shapes accumulate in drawing order', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({ clientX: 50, clientY: 50 });
    pointer('pointerup', 50, 750);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green' },
      { from: [0, 0], to: [7, 0], brush: 'green' }
    ]);
  });

  test('flipped boards map pixels to mirrored squares', () => {
    const { handle, down, pointer } = mount(true);
    down({});
    assert.deepStrictEqual(handle.current.pending?.from, [5, 6]);
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [5, 6], to: [7, 1], brush: 'green' }
    ]);
  });

  test('releasing outside the board discards the drawing', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 900, 50);
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('moving outside hides the preview until the pointer returns', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointermove', 650, 50);
    pointer('pointermove', -10, 50);
    const outside = handle.current.pending;
    assert.equal(outside, null);
    pointer('pointermove', 650, 50);
    assert.deepStrictEqual(handle.current.pending?.to, [0, 6]);
  });

  test('cancel ends the gesture and removes every listener', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointercancel', 160, 260);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('losing the pressed button or window focus lets the next gesture start', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointermove', 650, 50, 0);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
    down({});
    assert.ok(handle.current.pending);
    actSync(() => fire(fakeWindow, 'blur'));
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
    down({});
    pointer('pointerup', 650, 50);
    assert.equal(handle.current.shapes.length, 1);
  });

  test('primary drags in Arrow mode accumulate and share toggling with right drags', () => {
    const { handle, down, pointer } = mount(false, true, true);
    down({ button: 0 });
    pointer('pointermove', 650, 50, 1);
    assert.deepStrictEqual(handle.current.pending?.to, [0, 6]);
    pointer('pointerup', 650, 50, 0);
    down({ button: 0, clientX: 50 });
    pointer('pointerup', 650, 150, 0);
    assert.equal(handle.current.shapes.length, 2);
    down({});
    pointer('pointerup', 650, 50, 0);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 0], to: [1, 6], brush: 'green', pinned: true }
    ]);
    actSync(() => handle.current.clear());
    assert.equal(handle.current.shapes.length, 1);
  });

  test('pressing outside the board starts nothing', () => {
    const { handle, down, calls } = mount();
    down({ clientX: 801 });
    down({ clientY: -1 });
    assert.deepStrictEqual(calls, []);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('an unsized or missing grid starts nothing', () => {
    const unsized = mount(false, false);
    unsized.down({});
    assert.equal(unsized.handle.current.pending, null);
    const missing = track(
      renderHook(() => useBoardDrawing({ current: null }, false))
    );
    actSync(() =>
      missing.current.handlers.onPointerDownCapture({
        button: 2,
        shiftKey: false,
        altKey: false,
        clientX: 1,
        clientY: 1,
        preventDefault: () => {},
        stopPropagation: () => {}
      } as unknown as Parameters<
        typeof missing.current.handlers.onPointerDownCapture
      >[0])
    );
    assert.equal(missing.current.pending, null);
  });

  test('a plain left click clears all shapes', () => {
    const { handle, down, pointer, calls } = mount();
    down({});
    pointer('pointerup', 650, 50);
    calls.length = 0;
    down({ button: 0 });
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.deepStrictEqual(calls, []);
    assert.equal(handle.current.pending, null);
  });

  test('clearing an empty board keeps the same array', () => {
    const { handle, down } = mount();
    const before = handle.current.shapes;
    down({ button: 0 });
    assert.equal(handle.current.shapes, before);
  });

  test('a middle click neither clears nor draws', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    down({ button: 1 });
    assert.equal(handle.current.shapes.length, 1);
    assert.equal(handle.current.pending, null);
  });

  test('clear removes shapes on demand', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    actSync(() => handle.current.clear());
    assert.deepStrictEqual(handle.current.shapes, []);
  });

  test('the context menu is suppressed', () => {
    const { handle } = mount();
    const calls: string[] = [];
    handle.current.handlers.onContextMenu({
      preventDefault: () => calls.push('default')
    });
    assert.deepStrictEqual(calls, ['default']);
  });

  test('unmounting mid-gesture removes window listeners', () => {
    const { handle, down } = mount();
    down({});
    assert.deepStrictEqual(listeners(), [1, 1, 1]);
    handle.unmount();
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('the highlight tool toggles a square and keeps the others', () => {
    const { handle } = mount();
    actSync(() => handle.current.markSquare([3, 3]));
    assert.deepStrictEqual(handle.current.highlights, [
      { square: [3, 3], brush: 'yellow' }
    ]);
    actSync(() => handle.current.markSquare([4, 4]));
    assert.deepStrictEqual(handle.current.highlights, [
      { square: [3, 3], brush: 'yellow' },
      { square: [4, 4], brush: 'yellow' }
    ]);
    actSync(() => handle.current.markSquare([3, 3]));
    assert.deepStrictEqual(handle.current.highlights, [
      { square: [4, 4], brush: 'yellow' }
    ]);
  });

  test('the arrow tool anchors the first click and draws on the second', () => {
    const { handle } = mount();
    actSync(() => handle.current.markArrow([2, 1]));
    assert.deepStrictEqual(handle.current.anchor, {
      from: [2, 1],
      to: [2, 1],
      brush: 'green'
    });
    assert.deepStrictEqual(handle.current.shapes, []);
    actSync(() => handle.current.markArrow([0, 6]));
    assert.equal(handle.current.anchor, null);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green', pinned: true }
    ]);
  });

  test('repeating an arrow removes it and a same-square click draws nothing', () => {
    const { handle } = mount();
    actSync(() => handle.current.markArrow([2, 1]));
    actSync(() => handle.current.markArrow([0, 6]));
    actSync(() => handle.current.markArrow([2, 1]));
    actSync(() => handle.current.markArrow([0, 6]));
    assert.deepStrictEqual(handle.current.shapes, []);
    actSync(() => handle.current.markArrow([3, 3]));
    actSync(() => handle.current.markArrow([3, 3]));
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.equal(handle.current.anchor, null);
  });

  test('cancelArrow drops the pending anchor and keeps drawn arrows', () => {
    const { handle } = mount();
    actSync(() => handle.current.markArrow([2, 1]));
    actSync(() => handle.current.markArrow([0, 6]));
    actSync(() => handle.current.markArrow([4, 4]));
    actSync(() => handle.current.cancelArrow());
    assert.equal(handle.current.anchor, null);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green', pinned: true }
    ]);
  });

  test('clearMarks removes drawn arrows, highlights and the pending anchor', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointerup', 650, 50);
    actSync(() => handle.current.markSquare([1, 1]));
    actSync(() => handle.current.markArrow([2, 2]));
    actSync(() => handle.current.markArrow([0, 6]));
    actSync(() => handle.current.markArrow([4, 4]));
    actSync(() => handle.current.clearMarks());
    assert.deepStrictEqual(handle.current.shapes, []);
    assert.deepStrictEqual(handle.current.highlights, []);
    assert.equal(handle.current.anchor, null);
  });
});
