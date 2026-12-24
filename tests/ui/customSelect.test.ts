import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement as h } from 'react';

import { CustomSelect } from '@/ui/CustomSelect';

import { actSync } from '@tests/support/dom';
import {
  render,
  screen,
  type TestElement,
  user
} from '@tests/support/domEnvironment';

import { recorder } from './componentSetup';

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

  test('clicking the box toggles the list and clicking elsewhere closes it', () => {
    const { calls, box } = fruitSelect();
    const expanded = () => box.getAttribute('aria-expanded');
    assert.equal(expanded(), 'false');
    assert.equal(active(box), undefined);
    user.click(box);
    assert.equal(expanded(), 'true');
    user.click(box);
    assert.equal(expanded(), 'false');
    user.click(box);
    actSync(() => {
      for (const type of ['pointerdown', 'mousedown', 'click'])
        document.body.dispatchEvent(new Event(type, { bubbles: true }));
    });
    assert.equal(expanded(), 'false');
    assert.deepEqual(calls, []);
  });

  test('Escape reaches the page only when the list is closed', () => {
    const { box } = fruitSelect();
    let reached = 0;
    const count = () => reached++;
    document.body.addEventListener('keydown', count);
    user.click(box);
    user.keyDown(box, 'Escape');
    assert.equal(reached, 0);
    user.keyDown(box, 'Escape');
    assert.equal(reached, 1);
    user.keyDown(box, 'ArrowDown');
    assert.equal(reached, 2);
    document.body.removeEventListener('keydown', count);
  });

  test('scrolls the active option into view while it is open', (t) => {
    const { box } = fruitSelect();
    const shown: Array<[string, unknown]> = [];
    for (const option of screen.getAllByRole('option'))
      t.mock.method(
        option as never,
        'scrollIntoView' as never,
        ((how: unknown) => shown.push([option.textContent, how])) as never
      );
    user.click(box);
    user.keyDown(box, 'Home');
    user.keyDown(box, 'Escape');
    assert.deepEqual(shown, [
      ['Banana', { block: 'nearest' }],
      ['Apple', { block: 'nearest' }]
    ]);
  });

  test('is named by its label and shows the placeholder without a choice', () => {
    render(
      h(CustomSelect<string>, {
        value: '',
        options: fruits,
        onChange: () => {},
        label: 'Fruit',
        placeholder: 'Pick one',
        compact: true
      })
    );
    const box = screen.getByRole('combobox', { name: 'Fruit' });
    assert.equal(box.textContent, 'Pick one');
    assert.equal(box.getAttribute('aria-label'), null);
    assert.ok(box.querySelector('.selectPlaceholder'));
    assert.equal(
      box.closest('.selectRoot')!.getAttribute('data-compact'),
      'true'
    );
    assert.equal(document.querySelectorAll('.selectCheck').length, 0);
    assert.equal(document.querySelectorAll('.selectValueIcon').length, 0);
  });

  test('a choice of zero is a choice', () => {
    render(
      h(CustomSelect<number>, {
        value: 0,
        options: [
          { value: 0, label: 'None' },
          { value: 1, label: 'One' }
        ],
        onChange: () => {},
        ariaLabel: 'Count'
      })
    );
    const box = screen.getByRole('combobox', { name: 'Count' });
    assert.equal(box.querySelector('.selectValueText')!.textContent, 'None');
    assert.equal(box.querySelector('.selectPlaceholder'), null);
  });

  test('marks the chosen, the active and the open state', () => {
    const { box } = fruitSelect();
    const names = (selector: string) =>
      Array.from(
        document.querySelectorAll(selector),
        (item) => item.textContent
      );
    assert.equal(box.getAttribute('aria-labelledby'), null);
    assert.equal(document.querySelectorAll('.selectLabel').length, 0);
    assert.deepEqual(names('.selectTriggerClosed'), ['Banana']);
    user.click(box);
    user.keyDown(box, 'Home');
    assert.deepEqual(names('.selectTriggerOpen'), ['Banana']);
    assert.equal(document.querySelectorAll('.selectIconOpen').length, 1);
    assert.deepEqual(names('.selectOptionSelected'), ['Banana']);
    assert.deepEqual(names('.selectOptionUnselected'), ['Apple', 'Cherry']);
    assert.deepEqual(names('.selectOptionActive'), ['Apple']);
    assert.equal(document.querySelectorAll('.selectCheck').length, 1);
    assert.equal(document.querySelectorAll('.selectValueText').length, 1);
  });

  test('shows the icon of the choice, or its own when that has none', () => {
    const icon = (name: string) => h('i', { className: name });
    const select = (value: string) =>
      h(CustomSelect<string>, {
        value,
        options: [
          { value: 'a', label: 'Apple', icon: icon('red') },
          { value: 'b', label: 'Banana' }
        ],
        onChange: () => {},
        ariaLabel: 'Fruit',
        icon: icon('own')
      });
    const shown = () =>
      screen
        .getByRole('combobox', { name: 'Fruit' })
        .querySelector('i')!
        .getAttribute('class');
    const { rerender } = render(select('a'));
    assert.equal(shown(), 'red');
    rerender(select('b'));
    assert.equal(shown(), 'own');
  });

  test('ties the box, the label and the list together', () => {
    render(
      h(CustomSelect<string>, {
        value: 'b',
        options: fruits,
        onChange: () => {},
        label: 'Fruit'
      })
    );
    const box = screen.getByRole('combobox', { name: 'Fruit' });
    const list = document.querySelector('[role="listbox"]')!;
    const label = document.querySelector('.selectLabel')!;
    assert.equal(
      box.closest('.selectRoot')!.hasAttribute('data-compact'),
      false
    );
    assert.equal(box.getAttribute('aria-controls'), list.id);
    assert.deepEqual(
      [box, list].map((part) => [
        part.getAttribute('aria-labelledby'),
        part.getAttribute('aria-label')
      ]),
      [
        [label.id, null],
        [label.id, null]
      ]
    );
    assert.deepEqual(
      screen
        .getAllByRole('option')
        .map((item) => item.getAttribute('tabindex')),
      ['-1', '-1', '-1']
    );
  });

  test('its list has the name given in words and says whether it is open', () => {
    const { box } = fruitSelect();
    const list = document.querySelector('[role="listbox"]')!;
    const dropdown = document.querySelector('.selectDropdown')!;
    const state = () => [
      dropdown.getAttribute('data-state'),
      dropdown.getAttribute('data-side')
    ];
    assert.equal(list.getAttribute('aria-label'), 'Fruit');
    assert.equal(list.getAttribute('aria-labelledby'), null);
    assert.deepEqual(state(), ['closed', null]);
    user.click(box);
    assert.deepEqual(state(), ['open', 'above']);
  });

  test('nothing is active or scrolled to while no option is chosen', () => {
    render(
      h(CustomSelect<string>, {
        value: '',
        options: [],
        onChange: () => {},
        ariaLabel: 'Empty'
      })
    );
    const box = screen.getByRole('combobox', { name: 'Empty' });
    user.click(box);
    assert.equal(box.getAttribute('aria-activedescendant'), null);
    assert.equal(box.textContent, 'Select...');
  });
});
