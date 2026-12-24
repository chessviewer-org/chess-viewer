import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { POPEYE_TWIN_TEMPLATES, POPEYE_ZERO_TEMPLATE } from 'problemist/popeye';
import { createElement as h, useState } from 'react';

import { PublicationFields } from '@/modules/fairy/PublicationFields';
import { StipulationField } from '@/modules/fairy/StipulationField';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let changes: unknown[] = [];

beforeEach(() => {
  changes = [];
});
afterEach(cleanup);

describe('stipulation field', () => {
  function Field({
    structured = false,
    initial = '',
    invalid = false
  }: {
    structured?: boolean;
    initial?: string;
    invalid?: boolean;
  }) {
    const [value, setValue] = useState(initial);
    return h(StipulationField, {
      id: 'stipulation',
      value,
      structured,
      invalid,
      onChange: (next: string) => {
        changes.push(next);
        setValue(next);
      }
    });
  }
  const input = () => document.getElementById('stipulation')!;
  const active = () =>
    document
      .getElementById(input().getAttribute('aria-activedescendant') ?? '')
      ?.getAttribute('data-index');
  const isOpen = () => input().getAttribute('aria-expanded');

  test('arrows open the list and stay inside it, Enter picks', () => {
    render(h(Field, {}));
    assert.equal(isOpen(), 'false');
    assert.equal(user.keyDown(input(), 'ArrowUp'), false);
    assert.deepEqual([isOpen(), active()], ['true', '0']);
    user.keyDown(input(), 'ArrowDown');
    user.keyDown(input(), 'ArrowDown');
    assert.equal(active(), '2');
    assert.equal(user.keyDown(input(), 'Enter'), false);
    assert.deepEqual(changes, ['h#2']);
    assert.equal(isOpen(), 'false');
    assert.equal(user.keyDown(input(), 'Enter'), true);
    user.keyDown(input(), 'ArrowDown');
    const last = screen.getAllByRole('option').length - 1;
    for (let step = 0; step < last + 3; step++)
      user.keyDown(input(), 'ArrowDown');
    assert.equal(active(), String(last));
  });

  test('Escape closes the list and other keys leave it open', () => {
    render(h(Field, {}));
    user.click(input());
    user.keyDown(input(), 'a');
    assert.equal(isOpen(), 'true');
    user.keyDown(input(), 'Escape');
    assert.equal(isOpen(), 'false');
  });

  test('names its list, its state and its limits', () => {
    const { container } = render(h(Field, {}));
    const box = container.querySelector('.box')!;
    const attributes = (names: string[]) =>
      names.map((name) => input().getAttribute(name));
    assert.deepEqual(
      attributes(['role', 'aria-autocomplete', 'maxlength', 'spellcheck']),
      ['combobox', 'list', '200', 'false']
    );
    assert.equal(input().getAttribute('placeholder'), 'For example #2');
    assert.equal(input().hasAttribute('aria-activedescendant'), false);
    assert.equal(input().hasAttribute('aria-invalid'), false);
    assert.equal(box.hasAttribute('data-open'), false);
    assert.equal(box.hasAttribute('data-invalid'), false);
    user.click(input());
    assert.equal(box.getAttribute('data-open'), 'true');
    assert.equal(
      input().getAttribute('aria-controls'),
      screen.getByRole('listbox').id
    );
    assert.equal(active(), '0');
    cleanup();
    const wrong = render(h(Field, { invalid: true })).container;
    assert.equal(input().getAttribute('aria-invalid'), 'true');
    assert.equal(
      wrong.querySelector('.box')!.getAttribute('data-invalid'),
      'true'
    );
  });

  test('opens on focus and closes when the focus leaves', () => {
    render(h(Field, {}));
    actSync(() => input().focus());
    assert.equal(isOpen(), 'true');
    actSync(() => input().blur());
    assert.equal(isOpen(), 'false');
  });

  test('marks the typed part until it is a whole stipulation', () => {
    const marks = (initial: string) => {
      render(h(Field, { initial }));
      user.click(input());
      const state = {
        marks: [...document.querySelectorAll('mark')].map(
          (mark) => mark.textContent
        ),
        chosen: screen
          .getAllByRole('option')
          .filter((option) => option.getAttribute('data-added') === 'true')
          .map((option) => option.querySelector('.optionName')!.textContent)
      };
      cleanup();
      return state;
    };
    const partial = marks(' SER ');
    assert.deepEqual(partial.chosen, []);
    assert.equal(partial.marks.length > 0, true);
    assert.deepEqual([...new Set(partial.marks)], ['ser']);
    assert.deepEqual(marks(' h#2 '), { marks: [], chosen: ['h#2'] });
  });

  test('a pasted line break becomes a space', () => {
    render(h(Field, {}));
    user.type(input(), 'h#2\n2 sols');
    assert.equal(changes.at(-1), 'h#2 2 sols');
  });

  test('a structured expression is plain text without a list', () => {
    render(h(Field, { structured: true }));
    user.click(input());
    assert.equal(user.keyDown(input(), 'ArrowDown'), true);
    for (const name of [
      'role',
      'aria-expanded',
      'aria-controls',
      'aria-autocomplete',
      'aria-activedescendant'
    ])
      assert.equal(input().hasAttribute(name), false, name);
    assert.equal(
      input().getAttribute('placeholder'),
      'Popeye SStipulation expression'
    );
    assert.equal(document.querySelector('[role="listbox"]'), null);
  });
});

test('publication fields limit names to 200 characters and notes to 4000', () => {
  render(
    h(PublicationFields, {
      metadata: { author: '', title: '', origin: '', remark: '', twin: '' },
      twinError: null,
      onChange: () => {}
    })
  );
  const limits = (selector: string) =>
    [...document.querySelectorAll(selector)].map((field) => [
      field.getAttribute('maxlength'),
      field.getAttribute('rows')
    ]);
  assert.deepEqual(limits('input'), [
    ['200', null],
    ['200', null],
    ['200', null]
  ]);
  assert.deepEqual(limits('textarea'), [
    ['4000', '2'],
    ['4000', '2']
  ]);
});

describe('twin templates', () => {
  const [name, template] = Object.entries(POPEYE_TWIN_TEMPLATES)[0]!;
  const press = (label: string, twin: string) => {
    changes = [];
    render(
      h(PublicationFields, {
        metadata: { author: '', title: '', origin: '', remark: '', twin },
        twinError: null,
        onChange: (key: string, value: string) => changes.push([key, value])
      })
    );
    user.click(screen.getByRole('button', { name: label }));
    cleanup();
    return changes;
  };

  test('fill an empty field', () => {
    assert.deepEqual(press(name, '  '), [['twin', template]]);
    assert.deepEqual(press('zero position', ''), [
      ['twin', POPEYE_ZERO_TEMPLATE]
    ]);
  });

  test('a twin goes to the end and the zero position to the start', () => {
    assert.deepEqual(press(name, 'Move e4 e3\n'), [
      ['twin', `Move e4 e3\n${template}`]
    ]);
    assert.deepEqual(press('zero position', 'Move e4 e3\n'), [
      ['twin', `${POPEYE_ZERO_TEMPLATE}\nMove e4 e3`]
    ]);
  });
});
