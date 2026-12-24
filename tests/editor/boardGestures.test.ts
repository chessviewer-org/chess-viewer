import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { actSync } from '@tests/support/dom';
import { fakeWindow, fire } from '@tests/support/editorEnv';

import { listeners, mountDrawing as mount } from './boardDrawingSetup';

describe('useBoardDrawing gestures', () => {
  test('Escape cancels the gesture unless another handler already took it', () => {
    const { handle, down } = mount();
    down({});
    const key = (props: Record<string, unknown>) => {
      let event: Event | undefined;
      actSync(() => {
        event = fire(fakeWindow, 'keydown', props);
      });
      return event!;
    };
    assert.equal(key({ key: 'Enter' }).defaultPrevented, false);
    key({ key: 'Escape', defaultPrevented: true });
    assert.ok(handle.current.pending);
    assert.equal(key({ key: 'Escape' }).defaultPrevented, true);
    assert.equal(handle.current.pending, null);
    assert.deepStrictEqual(listeners(), [0, 0, 0]);
  });

  test('a second pointer and foreign pointer events never steer the gesture', () => {
    const { handle, down, calls } = mount();
    down({});
    down({ pointerId: 2, clientX: 650, clientY: 50 });
    assert.deepStrictEqual(calls, ['default', 'stop']);
    actSync(() => {
      fire(fakeWindow, 'pointermove', {
        pointerId: 2,
        clientX: 650,
        clientY: 50,
        buttons: 2
      });
      fire(fakeWindow, 'pointerup', {
        pointerId: 2,
        clientX: 650,
        clientY: 50
      });
    });
    assert.deepStrictEqual(handle.current.pending, {
      from: [2, 1],
      to: [2, 1],
      brush: 'green'
    });
    assert.deepStrictEqual(listeners(), [1, 1, 1]);
  });

  test('AltGraph selects the blue brush', () => {
    const { handle, down } = mount();
    down({ getModifierState: (key: string) => key === 'AltGraph' });
    assert.equal(handle.current.pending?.brush, 'blue');
  });

  test('only the click that ends a primary drawing gesture is swallowed', () => {
    const { handle, down, pointer } = mount(false, true, true);
    const click = (detail: number) => {
      const calls: string[] = [];
      handle.current.handlers.onClickCapture({
        detail,
        preventDefault: () => calls.push('default'),
        stopPropagation: () => calls.push('stop')
      } as unknown as Parameters<
        typeof handle.current.handlers.onClickCapture
      >[0]);
      return calls;
    };
    down({ button: 0 });
    pointer('pointerup', 650, 50, 0);
    assert.deepStrictEqual(click(0), []);
    assert.deepStrictEqual(click(1), ['default', 'stop']);
    assert.deepStrictEqual(click(1), []);
    down({});
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(click(1), []);
  });

  test('a click with the arrow tool anchors the arrow for the next click', () => {
    const { handle, down, pointer } = mount(false, true, true);
    down({ button: 0 });
    pointer('pointerup', 150, 250, 0);
    assert.deepStrictEqual(handle.current.anchor?.from, [2, 1]);
    assert.deepStrictEqual(handle.current.shapes, []);
    down({ button: 0, clientX: 650, clientY: 50 });
    pointer('pointerup', 650, 50, 0);
    assert.equal(handle.current.anchor, null);
    assert.deepStrictEqual(handle.current.shapes, [
      { from: [2, 1], to: [0, 6], brush: 'green', pinned: true }
    ]);
  });

  test('two arrows from one square both stay', () => {
    const { handle, down, pointer } = mount();
    for (const x of [650, 350]) {
      down({});
      pointer('pointerup', x, 50);
    }
    assert.deepStrictEqual(
      handle.current.shapes.map(({ to }) => to),
      [
        [0, 6],
        [0, 3]
      ]
    );
  });

  test('a right drag ends when only the left button is still held', () => {
    const { handle, down, pointer } = mount();
    down({});
    pointer('pointermove', 650, 50, 3);
    assert.deepStrictEqual(handle.current.pending?.to, [0, 6]);
    pointer('pointermove', 350, 50, 1);
    assert.equal(handle.current.pending, null);
  });

  test('the board is measured from its own corner', () => {
    const { handle, down, grid } = mount();
    grid.rect = { left: 100, top: 200, width: 800, height: 800 };
    down({});
    assert.deepStrictEqual(handle.current.pending?.from, [0, 0]);
  });

  test('a finished gesture leaves no listener behind', () => {
    const { down, pointer } = mount();
    const all = () =>
      ['pointermove', 'pointerup', 'pointercancel', 'blur', 'keydown'].map(
        (type) => fakeWindow.listenerCount(type)
      );
    const before = all();
    down({});
    assert.deepStrictEqual(
      all(),
      before.map((count) => count + 1)
    );
    pointer('pointerup', 650, 50);
    assert.deepStrictEqual(all(), before);
  });
});
