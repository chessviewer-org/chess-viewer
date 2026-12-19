import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  useCopyToClipboard,
  useOutsideClick,
  useScrollLock
} from '@/lib/hooks/useDOM';

import { actAsync, renderHook } from '@tests/support/dom';
import { stubGlobal } from '@tests/support/globals';
import {
  fakeDocument,
  FakeElement,
  fakeWindow,
  keyEvent,
  refTo
} from '@tests/support/uiStateEnv';

import { advance, fakeTimers } from './uiSetup';

describe('useOutsideClick', () => {
  function mount(enabled = true) {
    const inside = new FakeElement('div');
    const child = new FakeElement('span');
    inside.append(child);
    const other = new FakeElement('div');
    const outside = new FakeElement('p');
    const calls: string[] = [];
    const refs = [refTo<HTMLElement>(inside), refTo<HTMLElement>(other)];
    const h = renderHook(
      (p: { handler: (event: Event) => void; enabled: boolean }) =>
        useOutsideClick(refs, p.handler, p.enabled),
      {
        handler: (event: Event) => {
          calls.push(event.type);
        },
        enabled
      }
    );
    const fire = (type: string, target: unknown, key?: string) => {
      const event =
        key === undefined ? new Event(type) : keyEvent(key, { type });
      Object.defineProperty(event, 'target', { value: target });
      fakeDocument.dispatchEvent(event);
    };
    return { h, calls, fire, child, inside, other, outside };
  }

  test('reports pointer and touch presses outside every ref', () => {
    const { calls, fire, outside } = mount();
    fire('mousedown', outside);
    fire('touchstart', outside);
    assert.deepStrictEqual(calls, ['mousedown', 'touchstart']);
  });

  test('ignores presses inside any ref, including descendants', () => {
    const { calls, fire, child, inside, other } = mount();
    fire('mousedown', inside);
    fire('mousedown', child);
    fire('touchstart', other);
    assert.deepStrictEqual(calls, []);
  });

  test('reports Escape from anywhere and ignores other keys', () => {
    const { calls, fire, child } = mount();
    fire('keydown', child, 'Escape');
    fire('keydown', child, 'Enter');
    assert.deepStrictEqual(calls, ['keydown']);
  });

  test('uses the latest handler', () => {
    const { h, fire, outside } = mount();
    const calls: string[] = [];
    h.rerender({ handler: () => calls.push('latest'), enabled: true });
    fire('mousedown', outside);
    assert.deepStrictEqual(calls, ['latest']);
  });

  test('is inert while disabled and cleans up on unmount', () => {
    const { h, calls, fire, outside } = mount(false);
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
    fire('mousedown', outside);
    assert.deepStrictEqual(calls, []);
    h.rerender({ handler: () => {}, enabled: true });
    assert.deepStrictEqual(fakeDocument.activeListeners(), [
      'keydown',
      'mousedown',
      'touchstart'
    ]);
    h.unmount();
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
  });
});

describe('useScrollLock', () => {
  const root = fakeDocument.documentElement;
  const body = fakeDocument.body;

  test('locks the page in place and restores everything when unlocked', () => {
    fakeWindow.scrollY = 120;
    root.clientWidth = 1000;
    root.offsetWidth = 1000;
    root.style.scrollbarGutter = 'auto';
    root.style.setProperty('--shell-viewport-width', '640px');
    const h = renderHook(
      (locked: boolean) => useScrollLock(locked),
      true as boolean
    );
    assert.deepStrictEqual(
      {
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        bodyOverflow: body.style.overflow,
        rootOverflow: root.style.overflow,
        gutter: root.style.scrollbarGutter,
        width: root.style.getPropertyValue('--shell-viewport-width'),
        rootModal: root.classList.contains('modal-open'),
        bodyModal: body.classList.contains('modal-open')
      },
      {
        position: 'fixed',
        top: '-120px',
        left: '0',
        right: '0',
        bodyOverflow: 'hidden',
        rootOverflow: 'hidden',
        gutter: 'stable',
        width: '1000px',
        rootModal: true,
        bodyModal: true
      }
    );
    h.rerender(false);
    assert.deepStrictEqual(
      {
        position: body.style.position,
        top: body.style.top,
        bodyOverflow: body.style.overflow,
        rootOverflow: root.style.overflow,
        gutter: root.style.scrollbarGutter,
        width: root.style.getPropertyValue('--shell-viewport-width'),
        rootModal: root.classList.contains('modal-open'),
        bodyModal: body.classList.contains('modal-open'),
        scrolled: fakeWindow.scrollToCalls
      },
      {
        position: '',
        top: '',
        bodyOverflow: '',
        rootOverflow: '',
        gutter: 'auto',
        width: '640px',
        rootModal: false,
        bodyModal: false,
        scrolled: [[0, 120]]
      }
    );
  });

  test('does not force a scrollbar gutter when there is no scrollbar', () => {
    root.clientWidth = 1024;
    root.offsetWidth = 1024;
    const h = renderHook(() => useScrollLock(true));
    assert.equal(root.style.scrollbarGutter, '');
    h.unmount();
    assert.equal(root.style.getPropertyValue('--shell-viewport-width'), '');
  });

  test('preserves the page width when a stable gutter is reserved', () => {
    root.clientWidth = 1024;
    root.offsetWidth = 1000;
    const h = renderHook(() => useScrollLock(true));
    assert.equal(
      root.style.getPropertyValue('--shell-viewport-width'),
      '1000px'
    );
    h.unmount();
  });

  test('blocks wheel and touch scrolling only while locked', () => {
    const h = renderHook(
      (locked: boolean) => useScrollLock(locked),
      true as boolean
    );
    const wheel = new Event('wheel', { cancelable: true });
    const touch = new Event('touchmove', { cancelable: true });
    fakeDocument.dispatchEvent(wheel);
    fakeDocument.dispatchEvent(touch);
    assert.deepStrictEqual(
      [wheel.defaultPrevented, touch.defaultPrevented],
      [true, true]
    );
    assert.deepStrictEqual(fakeDocument.activeListeners(), [
      'touchmove',
      'wheel'
    ]);
    h.rerender(false);
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
    const later = new Event('wheel', { cancelable: true });
    fakeDocument.dispatchEvent(later);
    assert.equal(later.defaultPrevented, false);
  });

  test('unmounting while locked releases the lock', () => {
    fakeWindow.scrollY = 40;
    const h = renderHook(() => useScrollLock(true));
    h.unmount();
    assert.equal(body.style.position, '');
    assert.equal(root.classList.contains('modal-open'), false);
    assert.deepStrictEqual(fakeWindow.scrollToCalls, [[0, 40]]);
  });

  test('an unlocked hook leaves the page untouched', () => {
    renderHook(() => useScrollLock(false));
    assert.equal(body.style.position, '');
    assert.deepStrictEqual(fakeWindow.scrollToCalls, []);
  });
});

describe('useCopyToClipboard', () => {
  test('flags the copy for 1.5 seconds after the clipboard accepts it', async (t) => {
    fakeTimers(t);
    const written: string[] = [];
    stubGlobal('navigator', {
      clipboard: {
        writeText: async (text: string) => {
          written.push(text);
        }
      }
    });
    const h = renderHook(() => useCopyToClipboard());
    assert.equal(h.current[0], false);
    await actAsync(async () => h.current[1]('fen text'));
    assert.deepStrictEqual(written, ['fen text']);
    assert.equal(h.current[0], true);
    advance(t, 1499);
    assert.equal(h.current[0], true);
    advance(t, 1);
    assert.equal(h.current[0], false);
  });

  test('stays unflagged and quiet when the clipboard rejects', async () => {
    stubGlobal('navigator', {
      clipboard: {
        writeText: async () => {
          throw new Error('denied');
        }
      }
    });
    const h = renderHook(() => useCopyToClipboard());
    await actAsync(async () => h.current[1]('x'));
    assert.equal(h.current[0], false);
  });
});
