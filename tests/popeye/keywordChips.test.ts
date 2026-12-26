import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { CONDITION_GRAMMAR } from 'problemist/popeye';
import { createElement as h, useState } from 'react';

import { KeywordEditor } from '@/modules/fairy/KeywordEditor';

import { KEYWORDS } from '@tests/support/appDataFixtures';
import { settle } from '@tests/support/appHarness';
import { actAsync, actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let changes: string[] = [];

beforeEach(() => {
  changes = [];
});
afterEach(cleanup);

function Editor({
  initial,
  noun,
  invalid
}: {
  initial: string;
  noun: 'condition' | 'option';
  invalid: boolean;
}) {
  const [value, setValue] = useState(initial);
  return h(KeywordEditor, {
    id: 'editor',
    noun,
    keywords: KEYWORDS,
    grammar: CONDITION_GRAMMAR,
    value,
    invalid,
    describedBy: 'help',
    onChange: (next: string) => {
      changes.push(next);
      setValue(next);
    }
  });
}

const open = (
  initial = '',
  noun: 'condition' | 'option' = 'condition',
  invalid = false
) => render(h(Editor, { initial, noun, invalid }));
const combo = () => screen.getByRole('combobox');
const box = () => combo().closest('.box')!;
const expanded = () => combo().getAttribute('aria-expanded');
const focused = () => document.activeElement as unknown;
const press = async (target: ReturnType<typeof combo>, key: string) => {
  user.keyDown(target, key);
  await actAsync(settle);
};
const edit = async (text: string) => {
  user.click(screen.getByRole('button', { name: text }));
  await actAsync(settle);
  return screen.getByRole('textbox', {
    name: `Parameters for ${text.split(' ')[0]}`
  });
};

describe('editing the text of an added condition', () => {
  test('Escape keeps the old text', async () => {
    open('Circe\nMadrasi');
    const input = await edit('Circe');
    assert.ok(focused() === input);
    const size = () => input.getAttribute('size');
    assert.equal(size(), '6');
    assert.equal(input.getAttribute('spellcheck'), 'false');
    user.type(input, 'Circe Rex');
    assert.equal(size(), '10');
    assert.equal(user.keyDown(input, 'a'), true);
    await press(input, 'Escape');
    assert.deepEqual(changes, []);
    assert.ok(screen.getByRole('button', { name: 'Circe' }));
  });

  test('Enter saves once and returns to the search', async () => {
    open('Circe\nMadrasi');
    const input = await edit('Circe');
    user.type(input, 'Circe Rex');
    assert.equal(user.keyDown(input, 'Enter'), false);
    await actAsync(settle);
    assert.deepEqual(changes, ['Circe Rex\nMadrasi']);
    assert.ok(focused() === combo());
  });

  test('leaving the field saves it, also after an earlier Escape', async () => {
    open('Circe');
    await press(await edit('Circe'), 'Escape');
    const input = await edit('Circe');
    user.type(input, 'Circe Rex');
    actSync(() => input.blur());
    assert.deepEqual(changes, ['Circe Rex']);
  });
});

describe('the box around the conditions', () => {
  test('opens for typing, is closed by leaving and names the first match', async () => {
    open('Circe');
    assert.equal(expanded(), 'false');
    assert.equal(combo().getAttribute('aria-activedescendant'), null);
    assert.equal(box().hasAttribute('data-open'), false);
    actSync(() => combo().focus());
    assert.equal(expanded(), 'true');
    assert.equal(box().hasAttribute('data-open'), true);
    assert.match(combo().getAttribute('aria-activedescendant')!, /-0$/);
    user.type(combo(), 'nothing like it');
    assert.equal(combo().getAttribute('aria-activedescendant'), null);
    assert.match(box().textContent, /No condition matches “nothing like it”\./);
    actSync(() => combo().blur());
    assert.equal(expanded(), 'false');
    user.click(combo());
    assert.equal(expanded(), 'true');
    await press(combo(), 'Escape');
    assert.equal(expanded(), 'false');
    user.type(combo(), 'mad');
    assert.equal(expanded(), 'true');
  });

  test('pressing its empty area moves into the search', () => {
    open('Circe');
    const down = (target: ReturnType<typeof box>) => {
      const event = new Event('mousedown', { bubbles: true, cancelable: true });
      actSync(() => void target.dispatchEvent(event));
      return event.defaultPrevented;
    };
    assert.equal(down(screen.getByRole('button', { name: 'Circe' })), false);
    assert.ok(focused() !== combo());
    assert.equal(down(box()), true);
    assert.ok(focused() === combo());
  });

  test('an unknown word is refused until the text changes', async () => {
    open();
    user.type(combo(), 'xyz');
    await press(combo(), 'Enter');
    assert.match(
      screen.getByRole('alert').textContent,
      /^Popeye does not recognise “xyz”/
    );
    assert.equal(combo().getAttribute('aria-invalid'), 'true');
    assert.equal(box().hasAttribute('data-invalid'), true);
    user.type(combo(), 'mad');
    assert.equal(screen.queryByRole('alert'), null);
    assert.equal(combo().getAttribute('aria-invalid'), null);
    assert.equal(box().hasAttribute('data-invalid'), false);
  });

  test('is marked when the whole value is invalid', () => {
    open('Circe', 'condition', true);
    assert.equal(combo().getAttribute('aria-invalid'), 'true');
    assert.equal(box().hasAttribute('data-invalid'), true);
    assert.equal(combo().getAttribute('aria-describedby'), 'help');
  });

  for (const [noun, empty, filled] of [
    ['condition', 'Search conditions…', 'Add a condition'],
    ['option', 'Search options…', 'Add an option']
  ] as const)
    test(`asks for ${noun}s in words`, () => {
      const view = open('', noun);
      assert.equal(combo().getAttribute('placeholder'), empty);
      view.unmount();
      open('Circe', noun);
      assert.equal(combo().getAttribute('placeholder'), filled);
    });

  test('chips show what the keyword accepts and mark unknown ones', () => {
    open('Circe\nZZZ top');
    const known = screen.getByRole('button', { name: 'Circe' });
    const unknown = screen.getByRole('button', { name: 'ZZZ top' });
    assert.deepEqual(
      [known, unknown].map((chip) => [
        chip.getAttribute('title'),
        chip.closest('li')!.hasAttribute('data-invalid')
      ]),
      [
        ['Optional: Circe variant', false],
        ['Edit parameters', true]
      ]
    );
  });

  for (const [value, rows] of [
    ['', '3'],
    ['Circe\nMadrasi\nCirce', '4']
  ] as const)
    test(`the text form has ${rows} rows`, () => {
      open(value);
      user.click(
        screen.getByRole('button', { name: 'Edit conditions as Popeye text' })
      );
      const area = document.querySelector('textarea')!;
      assert.equal(area.getAttribute('rows'), rows);
      assert.equal(area.value, value);
    });
});
