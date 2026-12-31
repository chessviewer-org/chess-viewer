import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  type EditorKeyboardActions,
  useEditorKeyboard,
  useEscapeKey
} from '@/lib/hooks/useKeyboard';

import { renderHook } from '@tests/support/dom';
import { FakeElement, fakeWindow, keyEvent } from '@tests/support/uiStateEnv';

import './uiSetup';

describe('useEscapeKey', () => {
  test('calls the latest handler for Escape only', () => {
    const calls: string[] = [];
    const h = renderHook(
      (handler: () => void) => useEscapeKey(handler),
      () => {
        calls.push('first');
      }
    );
    fakeWindow.dispatchEvent(keyEvent('a'));
    assert.equal(calls.length, 0);
    h.rerender(() => {
      calls.push('second');
    });
    fakeWindow.dispatchEvent(keyEvent('Escape'));
    assert.deepStrictEqual(calls, ['second']);
  });

  test('leaves an Escape that a dialog, field or input method used', () => {
    let calls = 0;
    const h = renderHook(() => useEscapeKey(() => calls++));
    const handled = keyEvent('Escape');
    handled.preventDefault();
    fakeWindow.dispatchEvent(handled);
    fakeWindow.dispatchEvent(keyEvent('Escape', { isComposing: true }));
    assert.equal(calls, 0);
    fakeWindow.dispatchEvent(keyEvent('Escape'));
    assert.equal(calls, 1);
    h.unmount();
  });

  test('a key held down after closing a dialog does not leave the page', () => {
    let calls = 0;
    const h = renderHook(() => useEscapeKey(() => calls++));
    fakeWindow.dispatchEvent(keyEvent('Escape', { repeat: true }));
    assert.equal(calls, 0);
    fakeWindow.dispatchEvent(keyEvent('Escape', { repeat: false }));
    assert.equal(calls, 1);
    h.unmount();
  });

  test('removes its listener on unmount', () => {
    const h = renderHook(() => useEscapeKey(() => {}));
    assert.deepStrictEqual(fakeWindow.activeListeners(), ['keydown']);
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});

describe('useEditorKeyboard', () => {
  function mount(enabled = true) {
    const calls: string[] = [];
    const record = (name: string) => () => calls.push(name);
    const actions: EditorKeyboardActions = {
      onFlip: record('flip'),
      onUndo: record('undo'),
      onRedo: record('redo'),
      onDelete: record('delete'),
      onEscape: record('escape')
    };
    const h = renderHook(
      (p: { actions: EditorKeyboardActions; enabled: boolean }) =>
        useEditorKeyboard(p.actions, { enabled: p.enabled }),
      { actions, enabled }
    );
    const send = (key: string, init?: Parameters<typeof keyEvent>[1]) => {
      const event = keyEvent(key, init);
      fakeWindow.dispatchEvent(event);
      return event;
    };
    return { h, calls, actions, send, record };
  }

  test('maps modifier shortcuts to undo and redo and prevents default', () => {
    const { calls, send } = mount();
    const events = [
      send('z', { ctrlKey: true }),
      send('Z', { metaKey: true }),
      send('z', { ctrlKey: true, shiftKey: true }),
      send('y', { ctrlKey: true }),
      send('Y', { metaKey: true })
    ];
    assert.deepStrictEqual(calls, ['undo', 'undo', 'redo', 'redo', 'redo']);
    assert.deepStrictEqual(
      events.map((event) => event.defaultPrevented),
      [true, true, true, true, true]
    );
  });

  test('maps plain keys to flip, delete and escape', () => {
    const { calls, send } = mount();
    const flip = send('f');
    send('F');
    const remove = send('Delete');
    send('Backspace');
    const escape = send('Escape');
    assert.deepStrictEqual(calls, [
      'flip',
      'flip',
      'delete',
      'delete',
      'escape'
    ]);
    assert.equal(flip.defaultPrevented, true);
    assert.equal(remove.defaultPrevented, true);
    assert.equal(escape.defaultPrevented, false);
  });

  test('arrow keys walk the game only where it can be walked', () => {
    const { h, calls, actions, send, record } = mount();
    const keys = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'];
    assert.deepEqual(
      keys.map((key) => send(key).defaultPrevented),
      [false, false, false, false]
    );
    h.rerender({
      actions: {
        ...actions,
        onStart: record('start'),
        onPrevious: record('previous'),
        onNext: record('next'),
        onEnd: record('end')
      },
      enabled: true
    });
    assert.deepEqual(
      keys.map((key) => send(key).defaultPrevented),
      [true, true, true, true]
    );
    send('ArrowLeft', { shiftKey: true });
    send('ArrowLeft', { altKey: true });
    send('ArrowLeft', { ctrlKey: true });
    send('ArrowLeft', { target: new FakeElement('input') });
    assert.deepEqual(calls, ['start', 'previous', 'next', 'end']);
  });

  test('ignores combinations that are not shortcuts', () => {
    const { calls, send } = mount();
    send('f', { ctrlKey: true });
    send('f', { altKey: true });
    send('Delete', { metaKey: true });
    send('Escape', { altKey: true });
    send('x');
    assert.deepStrictEqual(calls, []);
  });

  test('ignores events already handled, composing or typed into inputs', () => {
    const { calls, send } = mount();
    const handled = keyEvent('f');
    handled.preventDefault();
    fakeWindow.dispatchEvent(handled);
    send('f', { isComposing: true });
    send('f', { target: new FakeElement('input') });
    send('Delete', { target: new FakeElement('textarea') });
    assert.deepStrictEqual(calls, []);
    send('f', { target: new FakeElement('div') });
    assert.deepStrictEqual(calls, ['flip']);
  });

  test('missing actions are skipped but the key is still consumed', () => {
    const calls: string[] = [];
    const h = renderHook(() => useEditorKeyboard({}));
    const event = keyEvent('f');
    fakeWindow.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.deepStrictEqual(calls, []);
    h.unmount();
  });

  test('uses the latest actions without resubscribing', () => {
    const { h, calls, send } = mount();
    h.rerender({
      actions: { onFlip: () => calls.push('new flip') },
      enabled: true
    });
    assert.deepStrictEqual(fakeWindow.activeListeners(), ['keydown']);
    send('f');
    assert.deepStrictEqual(calls, ['new flip']);
  });

  test('does not listen while disabled and follows enabling and unmounting', () => {
    const { h, calls, actions, send } = mount(false);
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
    send('f');
    assert.deepStrictEqual(calls, []);
    h.rerender({ actions, enabled: true });
    send('f');
    assert.deepStrictEqual(calls, ['flip']);
    h.rerender({ actions, enabled: false });
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
    h.rerender({ actions, enabled: true });
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});
