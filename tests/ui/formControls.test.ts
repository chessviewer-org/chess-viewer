import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement as h } from 'react';

import { RadioSegments } from '@/modules/fairy/RadioSegments';
import { DatePicker } from '@/ui/DatePicker/DatePicker';
import pickerStyles from '@/ui/DatePicker/styles/date-picker.module.scss';

import { render, screen, user } from '@tests/support/domEnvironment';

import { recorder } from './componentSetup';

describe('RadioSegments', () => {
  const options = [
    { value: 'h', label: 'h#' },
    { value: 's', label: 's#' },
    { value: 'r', label: 'r#' }
  ];
  const group = (value: string, onChange: (value: string) => void) =>
    h(RadioSegments<string>, { label: 'Aim', value, options, onChange });

  test('keeps only the checked option in the tab order', () => {
    render(group('s', () => {}));
    assert.equal(
      screen.getByRole('radiogroup', { name: 'Aim' }).localName,
      'div'
    );
    assert.deepEqual(
      screen
        .getAllByRole('radio')
        .map((radio) => [
          radio.getAttribute('aria-checked'),
          radio.getAttribute('tabindex')
        ]),
      [
        ['false', '-1'],
        ['true', '0'],
        ['false', '-1']
      ]
    );
  });

  test('moves with arrows, wraps at the ends and jumps with Home and End', () => {
    const { calls, record } = recorder<string>();
    render(group('h', record));
    const [first, , last] = screen.getAllByRole('radio');
    user.keyDown(first!, 'ArrowLeft');
    user.keyDown(first!, 'ArrowRight');
    user.keyDown(last!, 'ArrowDown');
    user.keyDown(first!, 'End');
    user.keyDown(last!, 'Home');
    assert.deepEqual(calls, ['r', 's', 'h', 'r', 'h']);
    assert.ok(
      (document.activeElement as unknown) === first,
      'focus stays on the first radio'
    );
  });

  test('ignores held keys and other keys', () => {
    const { calls, record } = recorder<string>();
    render(group('h', record));
    const [first] = screen.getAllByRole('radio');
    assert.equal(user.keyDown(first!, 'ArrowRight', { repeat: true }), false);
    assert.equal(user.keyDown(first!, 'Enter'), true);
    assert.deepEqual(calls, []);
  });
});

describe('DatePicker', () => {
  const MARCH_15 = new Date(2026, 2, 15).getTime();

  function picker() {
    const { calls, record } = recorder<number | undefined>();
    render(
      h(DatePicker, { value: MARCH_15, onChange: record, placeholder: 'From' })
    );
    const trigger = screen.getByRole('button', { name: '15/03/2026' });
    user.click(trigger);
    return { calls, trigger };
  }

  function title() {
    return document.querySelector('[role="dialog"] [aria-live="polite"]')!
      .textContent;
  }

  function focusedDay() {
    return document.activeElement!.getAttribute('data-day');
  }

  function key(name: string) {
    user.keyDown(screen.getByRole('grid'), name);
  }

  test('opens on the selected day and moves through days and months', () => {
    const { calls, trigger } = picker();
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(title(), 'March 2026');
    assert.equal(focusedDay(), '15');
    key('ArrowRight');
    key('ArrowDown');
    assert.equal(focusedDay(), '23');
    key('ArrowUp');
    for (let step = 0; step < 16; step++) key('ArrowLeft');
    assert.equal(title(), 'February 2026');
    assert.equal(focusedDay(), '28');
    key('PageDown');
    assert.equal(title(), 'March 2026');
    assert.equal(focusedDay(), '28');
    key('Enter');
    assert.deepEqual(calls, [new Date(2026, 2, 28).getTime()]);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, trigger);
  });

  test('month buttons change the view and Clear empties the value', () => {
    const { calls } = picker();
    user.click(screen.getByRole('button', { name: 'Next month' }));
    assert.equal(title(), 'April 2026');
    user.click(screen.getByRole('button', { name: 'Previous month' }));
    user.click(screen.getByRole('button', { name: 'Previous month' }));
    assert.equal(title(), 'February 2026');
    user.click(screen.getByRole('button', { name: 'Clear' }));
    assert.deepEqual(calls, [undefined]);
  });

  test('without a value it shows its placeholder and marks no day', () => {
    render(
      h(DatePicker, { value: null, onChange: () => {}, placeholder: 'From' })
    );
    const trigger = screen.getByRole('button', { name: 'From' });
    assert.equal(
      trigger.querySelector('span')!.className,
      pickerStyles.dpPlaceholder
    );
    user.click(trigger);
    assert.equal(document.querySelectorAll('[aria-selected="true"]').length, 0);
  });

  test('waits out of sight until it is opened, and closes on a second press', () => {
    render(h(DatePicker, { value: MARCH_15, onChange: () => {}, label: 'To' }));
    const trigger = screen.getByRole('button', { name: 'To' });
    assert.equal(
      trigger.querySelector('span')!.className,
      pickerStyles.dpValue
    );
    const popup = document.querySelector<HTMLElement>('[role="dialog"]')!;
    const state = () => [
      popup.style.visibility,
      popup.style.left === '-9999px',
      popup.style.top === '-9999px',
      popup.getAttribute('data-state'),
      popup.getAttribute('aria-hidden')
    ];
    const hidden = ['hidden', true, true, 'closed', 'true'];
    assert.deepEqual(state(), hidden);
    user.click(trigger);
    assert.deepEqual(state(), ['visible', false, false, 'open', 'false']);
    assert.deepEqual(
      [...document.querySelectorAll('[aria-selected="true"]')].map(
        (day) =>
          day.getAttribute('data-day') ??
          day.querySelector('[data-day]')?.getAttribute('data-day')
      ),
      ['15']
    );
    user.click(trigger);
    assert.deepEqual(state(), hidden);
  });

  test('Escape closes without choosing and clicking a day chooses it', () => {
    const { calls, trigger } = picker();
    key('Escape');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(calls, []);
    user.click(trigger);
    user.click(document.querySelector('[data-day="3"]')!);
    assert.deepEqual(calls, [new Date(2026, 2, 3).getTime()]);
  });
});
