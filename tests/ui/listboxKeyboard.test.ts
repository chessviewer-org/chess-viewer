import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  useListboxKeyboard,
  type UseListboxKeyboardParams
} from '@/lib/hooks/useListboxKeyboard';

import { actSync, renderHook } from '@tests/support/dom';
import { reactKeyEvent } from '@tests/support/uiStateEnv';

import { fakeTimers } from './uiSetup';

describe('useListboxKeyboard', () => {
  const LABELS = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'Date'];

  function mount(overrides: Partial<UseListboxKeyboardParams> = {}) {
    const calls = { open: 0, close: 0, select: [] as number[] };
    const props: UseListboxKeyboardParams = {
      isOpen: true,
      optionCount: LABELS.length,
      selectedIndex: 2,
      onOpen: () => calls.open++,
      onClose: () => calls.close++,
      onSelect: (index) => calls.select.push(index),
      ...overrides
    };
    const h = renderHook(
      (p: UseListboxKeyboardParams) => useListboxKeyboard(p),
      props
    );
    const press = (key: string, init?: Parameters<typeof reactKeyEvent>[1]) => {
      const event = reactKeyEvent(key, init);
      actSync(() => h.current.onKeyDown(event));
      return event;
    };
    return { h, calls, props, press };
  }

  const typeahead = { getOptionLabel: (index: number) => LABELS[index] ?? '' };

  test('starts on the selected option when opened and resets when closed', () => {
    const { h, props } = mount();
    assert.equal(h.current.activeIndex, 2);
    h.rerender({ ...props, isOpen: false });
    assert.equal(h.current.activeIndex, -1);
    h.rerender({ ...props, isOpen: true, selectedIndex: -1 });
    assert.equal(h.current.activeIndex, 0);
  });

  test('does not follow selection changes while open', () => {
    const { h, props } = mount();
    h.rerender({ ...props, selectedIndex: 4 });
    assert.equal(h.current.activeIndex, 2);
  });

  test('arrow keys move one option and clamp at both ends', () => {
    const { h, press } = mount({ selectedIndex: 3 });
    assert.equal(press('ArrowDown').defaultPrevented, true);
    assert.equal(h.current.activeIndex, 4);
    press('ArrowDown');
    assert.equal(h.current.activeIndex, 4);
    press('ArrowUp');
    assert.equal(h.current.activeIndex, 3);
    press('Home');
    assert.equal(h.current.activeIndex, 0);
    press('ArrowUp');
    assert.equal(h.current.activeIndex, 0);
    press('End');
    assert.equal(h.current.activeIndex, 4);
  });

  test('Home and End prevent default and jump to the first and last option', () => {
    const { h, press } = mount();
    assert.equal(press('End').defaultPrevented, true);
    assert.equal(h.current.activeIndex, 4);
    assert.equal(press('Home').defaultPrevented, true);
    assert.equal(h.current.activeIndex, 0);
  });

  test('arrows from no active option enter at the first or last option', () => {
    const { h, press } = mount();
    actSync(() => h.current.setActiveIndex(-1));
    press('ArrowDown');
    assert.equal(h.current.activeIndex, 0);
    actSync(() => h.current.setActiveIndex(-1));
    press('ArrowUp');
    assert.equal(h.current.activeIndex, 4);
  });

  test('an empty list keeps nothing active', () => {
    const { h, press } = mount({ optionCount: 0, selectedIndex: -1 });
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) press(key);
    assert.equal(h.current.activeIndex, -1);
  });

  test('shrinking the list clamps the active option', () => {
    const { h, props } = mount({ selectedIndex: 4 });
    h.rerender({ ...props, optionCount: 3 });
    assert.equal(h.current.activeIndex, 2);
    h.rerender({ ...props, optionCount: 0 });
    assert.equal(h.current.activeIndex, -1);
  });

  test('Enter selects the active option and is prevented', () => {
    const { calls, press } = mount();
    const event = press('Enter');
    assert.equal(event.defaultPrevented, true);
    assert.deepStrictEqual(calls.select, [2]);
  });

  test('Enter without an active option selects nothing', () => {
    const { h, calls, press } = mount();
    actSync(() => h.current.setActiveIndex(-1));
    const event = press('Enter');
    assert.equal(event.defaultPrevented, true);
    assert.deepStrictEqual(calls.select, []);
  });

  test('Space selects only when typeahead labels are provided', () => {
    const plain = mount();
    const plainEvent = plain.press(' ');
    assert.equal(plainEvent.defaultPrevented, false);
    assert.deepStrictEqual(plain.calls.select, []);
    const labelled = mount(typeahead);
    labelled.press(' ');
    labelled.press('Spacebar');
    assert.deepStrictEqual(labelled.calls.select, [2, 2]);
  });

  test('Escape closes and is prevented, Tab closes without preventing', () => {
    const { calls, press } = mount();
    assert.equal(press('Escape').defaultPrevented, true);
    assert.equal(calls.close, 1);
    assert.equal(press('Tab').defaultPrevented, false);
    assert.equal(calls.close, 2);
  });

  test('a closed listbox opens on navigation and activation keys only', () => {
    const { calls, press } = mount({ isOpen: false });
    for (const key of ['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Spacebar'])
      assert.equal(press(key).defaultPrevented, true, key);
    assert.equal(calls.open, 5);
    for (const key of ['Escape', 'Home', 'a', 'Tab'])
      assert.equal(press(key).defaultPrevented, false, key);
    assert.equal(calls.open, 5);
    assert.equal(calls.close, 0);
  });

  test('typeahead jumps to the next label with the typed prefix', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    assert.equal(h.current.activeIndex, 1);
    press('l');
    assert.equal(h.current.activeIndex, 2);
  });

  test('typeahead is case insensitive', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('C');
    assert.equal(h.current.activeIndex, 3);
  });

  test('typeahead wraps around the list and restarts after 500ms of silence', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 2, ...typeahead });
    press('b');
    assert.equal(h.current.activeIndex, 1);
    t.mock.timers.tick(499);
    press('l');
    assert.equal(h.current.activeIndex, 2);
    t.mock.timers.tick(500);
    press('b');
    assert.equal(h.current.activeIndex, 1);
  });

  test('every keystroke restarts the typeahead window', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    t.mock.timers.tick(400);
    press('l');
    t.mock.timers.tick(400);
    press('u');
    assert.equal(h.current.activeIndex, 2);
  });

  test('typeahead leaves the active option when nothing matches', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 2, ...typeahead });
    press('z');
    assert.equal(h.current.activeIndex, 2);
  });

  test('typeahead ignores modified keys and lists without labels', (t) => {
    fakeTimers(t);
    const labelled = mount({ selectedIndex: 0, ...typeahead });
    labelled.press('b', { ctrlKey: true });
    labelled.press('b', { metaKey: true });
    assert.equal(labelled.h.current.activeIndex, 0);
    const plain = mount({ selectedIndex: 0 });
    plain.press('b');
    assert.equal(plain.h.current.activeIndex, 0);
  });

  test('unmounting clears the typeahead timer', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    const clear = t.mock.method(globalThis, 'clearTimeout');
    h.unmount();
    assert.equal(clear.mock.callCount(), 1);
  });

  test('a list of one option can be used', () => {
    const { h, calls, press } = mount({ optionCount: 1, selectedIndex: -1 });
    assert.equal(h.current.activeIndex, 0);
    press('ArrowDown');
    press('Enter');
    assert.deepEqual(calls.select, [0]);
  });

  test('arrows leave the first option and never scroll the page', () => {
    const { h, press } = mount({ selectedIndex: 0 });
    press('ArrowDown');
    assert.equal(h.current.activeIndex, 1);
    assert.equal(press('ArrowUp').defaultPrevented, true);
  });

  test('typeahead without an active option looks from the first one', (t) => {
    fakeTimers(t);
    const { h, press } = mount(typeahead);
    actSync(() => h.current.setActiveIndex(-1));
    press('b');
    assert.equal(h.current.activeIndex, 1);
  });

  test('an earlier keystroke does not end the word being typed', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    t.mock.timers.tick(400);
    press('l');
    t.mock.timers.tick(400);
    press('d');
    assert.equal(h.current.activeIndex, 2);
    t.mock.timers.tick(500);
    press('d');
    assert.equal(h.current.activeIndex, 4);
  });

  test('nothing is active while closed or without options', () => {
    assert.equal(mount({ isOpen: false }).h.current.activeIndex, -1);
    assert.equal(
      mount({ optionCount: 0, selectedIndex: 0 }).h.current.activeIndex,
      -1
    );
  });

  test('typing on keeps the option that still matches', (t) => {
    fakeTimers(t);
    const labels = ['Date', 'Blueberry', 'Blackberry'];
    const { h, press } = mount({
      optionCount: 3,
      selectedIndex: 0,
      getOptionLabel: (index) => labels[index] ?? ''
    });
    press('b');
    press('l');
    assert.equal(h.current.activeIndex, 1);
    press('a');
    assert.equal(h.current.activeIndex, 2);
  });
});
