import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement as h } from 'react';

import { RadioSegments } from '@/modules/fairy/RadioSegments';
import { CustomSelect } from '@/ui/CustomSelect';
import { DatePicker } from '@/ui/DatePicker/DatePicker';

import {
  render,
  screen,
  type TestElement,
  user
} from '@tests/support/domEnvironment';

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

describe('CustomSelect', () => {
  const fruits = [
    { value: 'a', label: 'Apple' },
    { value: 'b', label: 'Banana' },
    { value: 'c', label: 'Cherry' }
  ];

  function fruitSelect() {
    const { calls, record } = recorder<string>();
    render(
      h(CustomSelect<string>, {
        value: 'b',
        options: fruits,
        onChange: record,
        ariaLabel: 'Fruit'
      })
    );
    return { calls, box: screen.getByRole('combobox', { name: 'Fruit' }) };
  }

  function active(box: TestElement) {
    const id = box.getAttribute('aria-activedescendant');
    return id ? document.querySelector(`#${id}`)?.textContent : undefined;
  }

  test('opens on the selected option and picks with the keyboard', () => {
    const { calls, box } = fruitSelect();
    assert.equal(box.textContent, 'Banana');
    user.keyDown(box, 'ArrowDown');
    assert.equal(box.getAttribute('aria-expanded'), 'true');
    assert.equal(active(box), 'Banana');
    user.keyDown(box, 'End');
    assert.equal(active(box), 'Cherry');
    user.keyDown(box, 'ArrowDown');
    assert.equal(active(box), 'Cherry');
    user.keyDown(box, 'Home');
    assert.equal(active(box), 'Apple');
    user.keyDown(box, 'Enter');
    assert.deepEqual(calls, ['a']);
    assert.equal(box.getAttribute('aria-expanded'), 'false');
  });

  test('typeahead and hovering move the active option; Escape closes without choosing', () => {
    const { calls, box } = fruitSelect();
    user.click(box);
    user.keyDown(box, 'c');
    assert.equal(active(box), 'Cherry');
    user.hover(screen.getByRole('option', { name: 'Apple' }));
    assert.equal(active(box), 'Apple');
    user.keyDown(box, 'Escape');
    assert.equal(box.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(calls, []);
  });

  test('clicking an option chooses it', () => {
    const { calls, box } = fruitSelect();
    user.click(box);
    assert.equal(
      screen
        .getByRole('option', { name: 'Banana' })
        .getAttribute('aria-selected'),
      'true'
    );
    user.click(screen.getByRole('option', { name: 'Cherry' }));
    assert.deepEqual(calls, ['c']);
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
