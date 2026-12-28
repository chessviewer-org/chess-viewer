import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { FairyProblem } from '@/modules/fairy/FairyProblem';
import { KeywordTextMode } from '@/modules/fairy/KeywordTextMode';
import { Listbox } from '@/modules/fairy/Listbox';
import { NamedPieceTile } from '@/modules/fairy/NamedPieceTile';
import { ProblemActionBar } from '@/modules/fairy/ProblemActionBar';
import { ProblemGroup } from '@/modules/fairy/ProblemGroup';
import { SymbolPages } from '@/modules/fairy/SymbolPalette/SymbolPages';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const noop = () => {};

test('the problem form explains the notation that is chosen', () => {
  render(
    h(FairyProblem, {
      fen: 'BeginProblem\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem',
      onChange: noop
    })
  );
  const hint = () =>
    document.querySelector('[id$="-stipulation-hint"]')!.textContent;
  const chosen = () =>
    screen
      .getAllByRole('radio')
      .find((radio) => radio.getAttribute('aria-checked') === 'true')
      ?.textContent;
  assert.equal(hint(), 'Type a goal or pick one from the list.');
  assert.equal(chosen(), 'Standard');
  user.click(screen.getByRole('radio', { name: 'Structured' }));
  assert.equal(hint(), 'A structured Popeye expression, for example 2->#1.');
  assert.equal(chosen(), 'Structured');
});

test('a group shows its error in place of the hint', () => {
  const note = (error: string | null) => {
    render(
      h(ProblemGroup, {
        id: 'g',
        label: 'Goal',
        hint: 'Hint',
        error,
        children: noop as () => null
      })
    );
    const { textContent, className } = document.querySelector('p')!;
    const role = document.querySelector('p')!.getAttribute('role');
    cleanup();
    return [textContent, className, role];
  };
  assert.deepEqual(note(null), ['Hint', 'hint', null]);
  assert.deepEqual(note('Wrong'), ['Wrong', 'error', 'alert']);
});

test('the action bar wakes up only when something changed', () => {
  const show = (dirty: boolean) => {
    render(
      h(ProblemActionBar, {
        status: 'Saved',
        state: 'saved',
        dirty,
        onDiscard: noop,
        onApply: noop
      })
    );
    const result = [
      document.querySelector('[data-pending]') !== null,
      ...screen.getAllByRole('button').map((button) => button.disabled)
    ];
    cleanup();
    return result;
  };
  assert.deepEqual(show(false), [false, true, true]);
  assert.deepEqual(show(true), [true, false, false]);
});

test('the text mode marks an invalid text', () => {
  const show = (invalid: boolean) => {
    render(
      h(KeywordTextMode, {
        id: 't',
        noun: 'condition',
        value: '',
        rows: 3,
        invalid,
        describedBy: undefined,
        inputRef: undefined,
        onChange: noop,
        onDone: noop
      })
    );
    const field = document.querySelector('textarea')!;
    const result = [
      field.getAttribute('aria-invalid'),
      field.parentElement!.getAttribute('data-invalid')
    ];
    cleanup();
    return result;
  };
  assert.deepEqual(show(true), ['true', 'true']);
  assert.deepEqual(show(false), [null, null]);
});

test('a list marks the active row, the added ones and the searched part', () => {
  const show = (props: object) =>
    render(
      h(Listbox, {
        id: 'l',
        label: 'Conditions',
        options: [
          { value: 'Circe', label: 'Circe', detail: 'x', selected: true },
          { value: 'AntiCirce', label: 'AntiCirce' }
        ],
        active: 1,
        highlight: 'circe',
        empty: 'Nothing',
        onActive: noop,
        onPick: noop,
        ...props
      })
    );
  show({});
  const rows = screen.getAllByRole('option');
  assert.deepEqual(
    rows.map((row) => [
      row.getAttribute('aria-selected'),
      row.getAttribute('data-added'),
      row.querySelector('svg') !== null,
      row.querySelector('.optionDetail') !== null,
      row.querySelector('mark')!.textContent
    ]),
    [
      ['false', 'true', true, true, 'Circe'],
      ['true', null, false, false, 'Circe']
    ]
  );
  const list = screen.getByRole('listbox');
  assert.equal(list.hasAttribute('data-inline'), false);
  assert.equal(list.textContent.includes('Nothing'), false);
  cleanup();
  show({ options: [], inline: true });
  assert.equal(screen.getByRole('listbox').textContent, 'Nothing');
  assert.equal(screen.getByRole('listbox').getAttribute('data-inline'), 'true');
});

test('a named piece is picked once by click or key and shows its badge', () => {
  const calls: string[] = [];
  const show = (hasAttributes: boolean) =>
    render(
      h(
        'div',
        {
          onClick: () => void calls.push('outside'),
          onKeyDown: () => void calls.push('outside key')
        },
        h(NamedPieceTile, {
          piece: 'K',
          label: 'king',
          title: 'king',
          selected: false,
          hasAttributes,
          image: null,
          onSelect: () => void calls.push('click'),
          onKeyboardPick: () => void calls.push('key')
        })
      )
    );
  show(true);
  assert.equal(document.querySelector('.badge') !== null, true);
  const tile = screen.getByRole('button');
  user.click(tile);
  user.keyDown(tile, 'Enter');
  user.keyDown(tile, ' ');
  user.keyDown(tile, 'a');
  assert.deepEqual(calls, ['click', 'key', 'key', 'outside key']);
  cleanup();
  show(false);
  assert.equal(document.querySelector('.badge') === null, true);
});

describe('the pages of symbols', () => {
  const groups = ['White', 'Black', 'Neutral', 'Markers'].map((label) => ({
    label,
    entries: []
  }));
  const show = (page: number) => {
    const steps: string[] = [];
    render(
      h(SymbolPages, {
        id: 's',
        hidden: false,
        pager: {
          page,
          pageCount: 2,
          goTo: noop,
          next: () => void steps.push('next'),
          prev: () => void steps.push('prev'),
          swipeHandlers: {}
        } as never,
        groups: groups.slice(page * 2, page * 2 + 2),
        markerControls: h('i', null, 'markers'),
        error: null,
        pieceImages: {}
      })
    );
    return steps;
  };
  const shown = () =>
    screen
      .getAllByRole('group')
      .map((group) => group.getAttribute('aria-label'))
      .filter((label) => groups.some((group) => group.label === label));

  test('offer the marker colours beside the markers', () => {
    show(0);
    assert.deepEqual(shown(), ['White', 'Black']);
    assert.equal(document.querySelector('i') === null, true);
    cleanup();
    show(1);
    assert.deepEqual(shown(), ['Neutral', 'Markers']);
    assert.equal(document.querySelector('i')!.textContent, 'markers');
  });

  test('turn with plain arrow keys', () => {
    const steps = show(0);
    const pages = screen.getByRole('toolbar');
    user.keyDown(pages, 'ArrowRight');
    user.keyDown(pages, 'ArrowLeft');
    user.keyDown(pages, 'ArrowUp');
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey'])
      user.keyDown(pages, 'ArrowRight', { [modifier]: true });
    assert.deepEqual(steps, ['next', 'prev']);
  });
});
