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
});
