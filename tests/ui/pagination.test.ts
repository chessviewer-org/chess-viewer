import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { TouchEvent as ReactTouchEvent } from 'react';

import { type PaginationState, usePagination } from '@/lib/hooks/usePagination';
import { useTabKeyboard } from '@/ui/layout/Sidebar/hooks/useTabKeyboard';

import { actSync, renderHook } from '@tests/support/dom';
import {
  asElement,
  FakeElement,
  reactKeyEvent
} from '@tests/support/uiStateEnv';

import './uiSetup';

describe('usePagination', () => {
  type Point = { clientX: number; clientY: number };
  const point = (clientX: number, clientY: number): Point => ({
    clientX,
    clientY
  });
  const touchEvent = (
    touches: Point[],
    changedTouches: Point[] = touches,
    defaultPrevented = false
  ) =>
    ({
      touches,
      changedTouches,
      defaultPrevented
    }) as unknown as ReactTouchEvent;

  const mount = (items = 25) => renderHook(() => usePagination(items, 10));

  function drag(
    h: { readonly current: PaginationState },
    from: Point,
    to: Point,
    between: (handlers: PaginationState['swipeHandlers']) => void = () => {}
  ) {
    actSync(() => {
      const handlers = h.current.swipeHandlers;
      handlers.onTouchStart(touchEvent([from]));
      between(handlers);
      handlers.onTouchEnd(touchEvent([], [to]));
    });
  }

  test('computes page counts including empty and zero page size', () => {
    const h = renderHook(
      ([items, per]: [number, number]) => usePagination(items, per),
      [25, 10] as [number, number]
    );
    assert.equal(h.current.pageCount, 3);
    h.rerender([30, 10]);
    assert.equal(h.current.pageCount, 3);
    h.rerender([31, 10]);
    assert.equal(h.current.pageCount, 4);
    h.rerender([0, 10]);
    assert.equal(h.current.pageCount, 1);
    h.rerender([3, 0]);
    assert.equal(h.current.pageCount, 3);
  });

  test('next and prev wrap around', () => {
    const h = mount();
    actSync(() => h.current.prev());
    assert.equal(h.current.page, 2);
    actSync(() => h.current.next());
    assert.equal(h.current.page, 0);
    actSync(() => h.current.next());
    actSync(() => h.current.next());
    assert.equal(h.current.page, 2);
  });

  test('goTo clamps to the valid page range', () => {
    const h = mount();
    actSync(() => h.current.goTo(99));
    assert.equal(h.current.page, 2);
    actSync(() => h.current.goTo(-4));
    assert.equal(h.current.page, 0);
    actSync(() => h.current.goTo(1));
    assert.equal(h.current.page, 1);
  });

  test('shrinking the item count pulls the page back into range', () => {
    const h = renderHook(
      (items: number) => usePagination(items, 10),
      25 as number
    );
    actSync(() => h.current.goTo(2));
    h.rerender(15);
    assert.equal(h.current.page, 1);
    h.rerender(0);
    assert.equal(h.current.page, 0);
  });

  test('a left swipe advances and a right swipe goes back', () => {
    const h = mount();
    drag(h, point(200, 100), point(100, 105));
    assert.equal(h.current.page, 1);
    drag(h, point(100, 100), point(300, 90));
    assert.equal(h.current.page, 0);
  });

  test('short and vertical gestures do not change the page', () => {
    const h = mount();
    drag(h, point(200, 100), point(170, 100));
    drag(h, point(200, 100), point(100, 250));
    assert.equal(h.current.page, 0);
  });

  test('a cancelled gesture does not change the page', () => {
    const h = mount();
    drag(h, point(200, 100), point(50, 100), (handlers) =>
      handlers.onTouchCancel()
    );
    assert.equal(h.current.page, 0);
  });

  test('a gesture that becomes multi-touch does not change the page', () => {
    const h = mount();
    drag(h, point(200, 100), point(50, 100), (handlers) =>
      handlers.onTouchMove(touchEvent([point(150, 100), point(10, 10)]))
    );
    assert.equal(h.current.page, 0);
  });

  test('a gesture that starts with several fingers does not change the page', () => {
    const h = mount();
    actSync(() => {
      const handlers = h.current.swipeHandlers;
      handlers.onTouchStart(touchEvent([point(200, 100), point(10, 10)]));
      handlers.onTouchEnd(touchEvent([], [point(50, 100)]));
    });
    assert.equal(h.current.page, 0);
  });

  test('a gesture handled by a child (default prevented) does not change the page', () => {
    const h = mount();
    actSync(() => {
      const handlers = h.current.swipeHandlers;
      handlers.onTouchStart(touchEvent([point(200, 100)]));
      handlers.onTouchEnd(touchEvent([], [point(50, 100)], true));
    });
    assert.equal(h.current.page, 0);
  });

  test('a swipe is single use: a second touch end without start does nothing', () => {
    const h = mount();
    drag(h, point(200, 100), point(50, 100));
    assert.equal(h.current.page, 1);
    actSync(() =>
      h.current.swipeHandlers.onTouchEnd(touchEvent([], [point(0, 100)]))
    );
    assert.equal(h.current.page, 1);
  });
});

describe('useTabKeyboard', () => {
  const TABS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  function mount(tabs = TABS) {
    const selected: string[] = [];
    const buttons = new Map(
      tabs.map((tab) => [tab.id, new FakeElement('button')])
    );
    const h = renderHook(
      (list: readonly { id: string }[]) =>
        useTabKeyboard(list, (id) => selected.push(id)),
      tabs
    );
    for (const [id, button] of buttons)
      h.current.register(id)(asElement<HTMLButtonElement>(button));
    const press = (key: string, from: string) => {
      const event = reactKeyEvent(key);
      actSync(() => h.current.onKeyDown(event, from));
      return event;
    };
    return { h, selected, buttons, press };
  }

  test('arrow keys move to the next and previous tab with wraparound', () => {
    const { selected, press } = mount();
    press('ArrowRight', 'a');
    press('ArrowDown', 'b');
    press('ArrowRight', 'c');
    press('ArrowLeft', 'a');
    press('ArrowUp', 'a');
    press('ArrowUp', 'b');
    assert.deepStrictEqual(selected, ['b', 'c', 'a', 'c', 'c', 'a']);
  });

  test('Home and End jump to the first and last tab', () => {
    const { selected, press } = mount();
    press('End', 'a');
    press('Home', 'c');
    assert.deepStrictEqual(selected, ['c', 'a']);
  });

  test('moving selects, focuses and scrolls the target tab into view', () => {
    const { buttons, press } = mount();
    const event = press('ArrowRight', 'a');
    const target = buttons.get('b');
    assert.equal(event.defaultPrevented, true);
    assert.equal(target?.focusCalls, 1);
    assert.deepStrictEqual(target?.scrollIntoViewCalls, [
      { block: 'nearest', inline: 'nearest' }
    ]);
    assert.equal(buttons.get('a')?.focusCalls, 0);
  });

  test('other keys and unknown tabs are ignored without preventing default', () => {
    const { selected, press } = mount();
    assert.equal(press('Enter', 'a').defaultPrevented, false);
    assert.equal(press('x', 'a').defaultPrevented, false);
    assert.equal(press('ArrowRight', 'missing').defaultPrevented, false);
    assert.deepStrictEqual(selected, []);
  });

  test('a single tab wraps onto itself', () => {
    const { selected, press } = mount([{ id: 'only' }]);
    press('ArrowRight', 'only');
    press('ArrowLeft', 'only');
    assert.deepStrictEqual(selected, ['only', 'only']);
  });

  test('an unregistered tab is still selected but cannot be focused', () => {
    const { h, selected, buttons, press } = mount();
    h.current.register('b')(null);
    press('ArrowRight', 'a');
    assert.deepStrictEqual(selected, ['b']);
    assert.equal(buttons.get('b')?.focusCalls, 0);
  });

  test('follows a changed tab list', () => {
    const { h, selected } = mount();
    h.rerender([{ id: 'a' }, { id: 'z' }]);
    actSync(() => h.current.onKeyDown(reactKeyEvent('End'), 'a'));
    assert.deepStrictEqual(selected, ['z']);
  });
});
