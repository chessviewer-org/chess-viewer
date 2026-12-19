import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  formatDate,
  getDaysInMonth,
  getFirstDayOfMonth,
  MONTH_NAMES,
  WEEK_DAYS
} from '@/ui/DatePicker/calendar';
import { useCalendarState } from '@/ui/DatePicker/hooks/useCalendarState';

import { actSync, renderHook } from '@tests/support/dom';
import {
  fakeDocument,
  FakeElement,
  reactKeyEvent,
  refTo
} from '@tests/support/uiStateEnv';

import './uiSetup';

describe('calendar helpers', () => {
  test('counts days in every kind of month including leap years', () => {
    assert.deepStrictEqual(
      [
        getDaysInMonth(2024, 1),
        getDaysInMonth(2023, 1),
        getDaysInMonth(1900, 1),
        getDaysInMonth(2000, 1),
        getDaysInMonth(2024, 0),
        getDaysInMonth(2024, 3),
        getDaysInMonth(2024, 11)
      ],
      [29, 28, 28, 29, 31, 30, 31]
    );
  });

  test('finds the weekday of the first of the month', () => {
    assert.deepStrictEqual(
      [
        getFirstDayOfMonth(2024, 0),
        getFirstDayOfMonth(2024, 1),
        getFirstDayOfMonth(2023, 9),
        getFirstDayOfMonth(2000, 0)
      ],
      [1, 4, 0, 6]
    );
  });

  test('formats dates as zero padded day/month/year', () => {
    assert.equal(formatDate(new Date(2024, 0, 5)), '05/01/2024');
    assert.equal(formatDate(new Date(2024, 11, 31).getTime()), '31/12/2024');
    assert.equal(formatDate('2024-03-09T12:00:00'), '09/03/2024');
  });

  test('exposes twelve month names and seven weekday headings', () => {
    assert.equal(MONTH_NAMES.length, 12);
    assert.equal(MONTH_NAMES[1], 'February');
    assert.deepStrictEqual(WEEK_DAYS, [
      'Su',
      'Mo',
      'Tu',
      'We',
      'Th',
      'Fr',
      'Sa'
    ]);
  });
});

describe('useCalendarState', () => {
  function mount(
    value: Date | string | number | null | undefined,
    isOpen = true
  ) {
    const grid = new FakeElement('div');
    for (let day = 1; day <= 31; day++)
      grid.append(new FakeElement('button', { 'data-day': String(day) }));
    const selected: number[] = [];
    const escapes = { count: 0 };
    const h = renderHook(
      (p: { isOpen: boolean }) =>
        useCalendarState({
          value,
          isOpen: p.isOpen,
          gridRef: refTo<HTMLElement>(grid),
          onSelect: (timestamp) => selected.push(timestamp),
          onEscape: () => escapes.count++
        }),
      { isOpen }
    );
    const view = () => ({
      year: h.current.year,
      month: h.current.month,
      day: h.current.focusedDay
    });
    const press = (key: string) => {
      const event = reactKeyEvent(key);
      actSync(() => h.current.onGridKeyDown(event));
      return event;
    };
    const focusedDay = () =>
      fakeDocument.activeElement?.getAttribute('data-day');
    return { h, grid, selected, escapes, view, press, focusedDay };
  }

  test('starts on the given date and focuses its day when open', () => {
    const c = mount(new Date(2024, 0, 31));
    assert.deepStrictEqual(c.view(), { year: 2024, month: 0, day: 31 });
    assert.equal(c.h.current.daysInMonth, 31);
    assert.equal(c.h.current.firstDay, 1);
    assert.equal(c.focusedDay(), '31');
  });

  test('accepts timestamps and date strings as the value', () => {
    assert.deepStrictEqual(mount(new Date(2023, 5, 9).getTime()).view(), {
      year: 2023,
      month: 5,
      day: 9
    });
    assert.deepStrictEqual(mount('2022-08-15T12:00:00').view(), {
      year: 2022,
      month: 7,
      day: 15
    });
  });

  test('defaults to today, including the leap day', (t) => {
    t.mock.timers.enable({
      apis: ['Date'],
      now: new Date(2024, 1, 29).getTime()
    });
    const c = mount(null);
    assert.deepStrictEqual(c.view(), { year: 2024, month: 1, day: 29 });
    assert.equal(c.h.current.daysInMonth, 29);
  });

  test('month navigation crosses year boundaries and leap months', () => {
    const c = mount(new Date(2023, 11, 15));
    actSync(() => c.h.current.nextMonth());
    assert.deepStrictEqual([c.h.current.year, c.h.current.month], [2024, 0]);
    actSync(() => c.h.current.nextMonth());
    assert.equal(c.h.current.daysInMonth, 29);
    actSync(() => c.h.current.previousMonth());
    actSync(() => c.h.current.previousMonth());
    assert.deepStrictEqual([c.h.current.year, c.h.current.month], [2023, 11]);
  });

  test('horizontal arrows roll over month and year boundaries', () => {
    const forward = mount(new Date(2024, 0, 31));
    forward.press('ArrowRight');
    assert.deepStrictEqual(forward.view(), { year: 2024, month: 1, day: 1 });
    const back = mount(new Date(2024, 0, 1));
    back.press('ArrowLeft');
    assert.deepStrictEqual(back.view(), { year: 2023, month: 11, day: 31 });
  });

  test('the leap day is reachable and the day after it is March 1', () => {
    const c = mount(new Date(2024, 1, 28));
    c.press('ArrowRight');
    assert.deepStrictEqual(c.view(), { year: 2024, month: 1, day: 29 });
    c.press('ArrowRight');
    assert.deepStrictEqual(c.view(), { year: 2024, month: 2, day: 1 });
    const common = mount(new Date(2023, 1, 28));
    common.press('ArrowRight');
    assert.deepStrictEqual(common.view(), { year: 2023, month: 2, day: 1 });
  });

  test('vertical arrows move by a week across months', () => {
    const down = mount(new Date(2024, 0, 31));
    down.press('ArrowDown');
    assert.deepStrictEqual(down.view(), { year: 2024, month: 1, day: 7 });
    const up = mount(new Date(2024, 0, 3));
    up.press('ArrowUp');
    assert.deepStrictEqual(up.view(), { year: 2023, month: 11, day: 27 });
  });

  test('PageDown and PageUp keep the day, clamped to the target month length', () => {
    const down = mount(new Date(2024, 0, 31));
    down.press('PageDown');
    assert.deepStrictEqual(down.view(), { year: 2024, month: 1, day: 29 });
    const up = mount(new Date(2024, 2, 31));
    up.press('PageUp');
    assert.deepStrictEqual(up.view(), { year: 2024, month: 1, day: 29 });
    const common = mount(new Date(2023, 2, 31));
    common.press('PageUp');
    assert.deepStrictEqual(common.view(), { year: 2023, month: 1, day: 28 });
  });

  test('PageDown and PageUp cross year boundaries', () => {
    const down = mount(new Date(2023, 11, 31));
    down.press('PageDown');
    assert.deepStrictEqual(down.view(), { year: 2024, month: 0, day: 31 });
    const up = mount(new Date(2024, 0, 31));
    up.press('PageUp');
    assert.deepStrictEqual(up.view(), { year: 2023, month: 11, day: 31 });
  });

  test('Home in a first week that starts in the previous month stops at day 1', () => {
    const c = mount(new Date(2024, 0, 3));
    c.press('Home');
    assert.equal(c.view().day, 1);
    c.press('Enter');
    assert.deepStrictEqual(c.selected, [new Date(2024, 0, 1).getTime()]);
  });

  test('Home and End go to the start and end of the week inside the month', () => {
    const middle = mount(new Date(2024, 0, 10));
    middle.press('End');
    assert.equal(middle.view().day, 13);
    middle.press('Home');
    assert.equal(middle.view().day, 7);
    const last = mount(new Date(2024, 0, 31));
    last.press('End');
    assert.equal(last.view().day, 31);
    const sunday = mount(new Date(2024, 0, 28));
    sunday.press('Home');
    assert.equal(sunday.view().day, 28);
  });

  test('Enter and Space select the focused day as a local timestamp', () => {
    const c = mount(new Date(2024, 0, 31));
    c.press('ArrowLeft');
    const enter = c.press('Enter');
    c.press(' ');
    assert.equal(enter.defaultPrevented, true);
    assert.deepStrictEqual(c.selected, [
      new Date(2024, 0, 30).getTime(),
      new Date(2024, 0, 30).getTime()
    ]);
  });

  test('selectDay selects the given day of the shown month', () => {
    const c = mount(new Date(2024, 1, 10));
    actSync(() => c.h.current.selectDay(29));
    assert.deepStrictEqual(c.selected, [new Date(2024, 1, 29).getTime()]);
  });

  test('Escape calls onEscape and unrelated keys are left alone', () => {
    const c = mount(new Date(2024, 0, 10));
    assert.equal(c.press('Escape').defaultPrevented, true);
    assert.equal(c.escapes.count, 1);
    assert.equal(c.press('a').defaultPrevented, false);
    assert.equal(c.press('Tab').defaultPrevented, false);
    assert.deepStrictEqual(c.view(), { year: 2024, month: 0, day: 10 });
    assert.deepStrictEqual(c.selected, []);
  });

  test('keyboard movement follows focus on the day buttons', () => {
    const c = mount(new Date(2024, 0, 31));
    c.press('ArrowLeft');
    assert.equal(c.focusedDay(), '30');
    c.press('ArrowDown');
    assert.equal(c.focusedDay(), '6');
  });

  test('opening focuses the selected day and nothing is focused while closed', () => {
    const c = mount(new Date(2024, 0, 31), false);
    assert.equal(fakeDocument.activeElement, null);
    c.h.rerender({ isOpen: true });
    assert.equal(c.focusedDay(), '31');
  });

  test('reopening on another month clamps the remembered day', () => {
    const c = mount(new Date(2024, 0, 31), false);
    c.h.rerender({ isOpen: true });
    actSync(() => c.h.current.nextMonth());
    c.h.rerender({ isOpen: false });
    c.h.rerender({ isOpen: true });
    assert.deepStrictEqual(c.view(), { year: 2024, month: 1, day: 29 });
    assert.equal(c.focusedDay(), '29');
  });

  test('reopening on the selected month returns to the selected day', () => {
    const c = mount(new Date(2024, 0, 31), false);
    c.h.rerender({ isOpen: true });
    c.press('ArrowUp');
    c.press('ArrowUp');
    assert.equal(c.view().day, 17);
    c.h.rerender({ isOpen: false });
    c.h.rerender({ isOpen: true });
    assert.equal(c.view().day, 31);
  });
});
