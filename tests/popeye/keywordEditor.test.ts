import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  CONDITION_GRAMMAR,
  type KeywordGrammar,
  OPTION_GRAMMAR
} from '@/lib/popeye/popeyeKeywords';
import { useKeywordEditor } from '@/modules/fairy/hooks/useKeywordEditor';

import { KEYWORDS } from '@tests/support/appDataFixtures';
import { actSync, renderHook } from '@tests/support/dom';

describe('keyword editor', () => {
  interface EditorProps {
    value: string;
    grammar: KeywordGrammar;
  }

  function setup(value = '', grammar: KeywordGrammar = CONDITION_GRAMMAR) {
    const changes: string[] = [];
    const refCalls: unknown[] = [];
    const h = renderHook(
      (props: EditorProps) =>
        useKeywordEditor({
          keywords: KEYWORDS,
          grammar: props.grammar,
          value: props.value,
          onChange: (next) => changes.push(next),
          inputRef: (element) => {
            refCalls.push(element);
          }
        }),
      { value, grammar }
    );
    return { h, changes, refCalls };
  }

  const press = (key: string) => {
    const prevented: boolean[] = [];
    const event = {
      key,
      preventDefault: () => prevented.push(true)
    } as never;
    return { event, prevented };
  };

  test('items and unique keys follow the value, including duplicates and unknown text', () => {
    const { h } = setup('Circe\nMadrasi\nCirce\nZZZ top');
    assert.deepEqual(h.current.items, [
      { keyword: 'Circe', text: 'Circe' },
      { keyword: 'Madrasi', text: 'Madrasi' },
      { keyword: 'Circe', text: 'Circe' },
      { keyword: null, text: 'ZZZ top' }
    ]);
    assert.deepEqual(h.current.keys, [
      'Circe#1',
      'Madrasi#1',
      'Circe#2',
      'ZZZ top#1'
    ]);
    h.unmount();
  });

  test('adding an abbreviation appends the full keyword on a new line', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.setQuery('mad'));
    actSync(() => h.current.setOpen(true));
    actSync(() => h.current.add('mad'));
    assert.deepEqual(changes, ['Circe\nMadrasi']);
    assert.equal(h.current.query, '');
    assert.equal(h.current.open, false);
    assert.equal(h.current.notice, '');
    assert.equal(h.current.editing, null);
    h.unmount();
  });

  test('the same keyword can be added twice', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.add('Circe'));
    assert.deepEqual(changes, ['Circe\nCirce']);
    h.unmount();
  });

  test('unknown and ambiguous keywords are refused with a notice and no change', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.add('  Bogus  '));
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “Bogus”, or the abbreviation is ambiguous.'
    );
    actSync(() => h.current.add('circ'));
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “circ”, or the abbreviation is ambiguous.'
    );
    actSync(() => h.current.add(''));
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “”, or the abbreviation is ambiguous.'
    );
    assert.deepEqual(changes, []);
    h.unmount();
  });

  test('a successful add clears an earlier notice', () => {
    const { h } = setup();
    actSync(() => h.current.add('Bogus'));
    actSync(() => h.current.add('Circe'));
    assert.equal(h.current.notice, '');
    h.unmount();
  });

  test('a keyword that takes parameters opens its inline editor after being added', () => {
    const { h, changes } = setup('Madrasi', OPTION_GRAMMAR);
    actSync(() => h.current.add('Defence'));
    assert.deepEqual(changes, ['Madrasi\nDefence']);
    assert.deepEqual(h.current.editing, { index: 1, text: 'Defence ' });
    h.unmount();
  });

  test('typed parameters are kept verbatim and need no inline editor', () => {
    const { h, changes } = setup('', OPTION_GRAMMAR);
    actSync(() => h.current.add('  Defence 2  '));
    assert.deepEqual(changes, ['Defence 2']);
    assert.equal(h.current.editing, null);
    h.unmount();
  });

  test('committing the inline editor normalises whitespace and replaces only that item', () => {
    const { h, changes } = setup('Madrasi\nDefence', OPTION_GRAMMAR);
    actSync(() => h.current.setEditing({ index: 1, text: '  Defence   3 ' }));
    actSync(() => h.current.commit());
    assert.deepEqual(changes, ['Madrasi\nDefence 3']);
    assert.equal(h.current.editing, null);
    h.unmount();
  });

  test('committing an empty edit removes the item', () => {
    const { h, changes } = setup('Madrasi\nDefence\nCirce', OPTION_GRAMMAR);
    actSync(() => h.current.setEditing({ index: 1, text: '   ' }));
    actSync(() => h.current.commit());
    assert.deepEqual(changes, ['Madrasi\nCirce']);
    h.unmount();
  });

  test('committing without an edit does nothing', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.commit());
    assert.deepEqual(changes, []);
    h.unmount();
  });

  test('options rank prefix matches first and flag the keywords already added', () => {
    const { h } = setup('Circe');
    actSync(() => h.current.setQuery('  ANTI circe'));
    assert.equal(h.current.term, 'anti');
    assert.deepEqual(h.current.options, [
      {
        value: 'Anticirce',
        label: 'Anticirce',
        detail: 'Circe family',
        selected: false
      }
    ]);
    actSync(() => h.current.setQuery(''));
    assert.deepEqual(
      h.current.options.map(({ value, selected }) => [value, selected]),
      [
        ['Anticirce', false],
        ['Circe', true],
        ['Defence', false],
        ['Madrasi', false],
        ['MaxSolutions', false]
      ]
    );
    h.unmount();
  });

  test('arrow keys open the list and move the highlight within its bounds', () => {
    const { h } = setup();
    const down = press('ArrowDown');
    actSync(() => h.current.onComboKey(down.event));
    assert.equal(h.current.open, true);
    assert.equal(h.current.active, 1);
    assert.deepEqual(down.prevented, [true]);
    for (let i = 0; i < 10; i++)
      actSync(() => h.current.onComboKey(press('ArrowDown').event));
    assert.equal(h.current.active, 4);
    for (let i = 0; i < 10; i++)
      actSync(() => h.current.onComboKey(press('ArrowUp').event));
    assert.equal(h.current.active, 0);
    h.unmount();
  });

  test('arrow keys with no matches keep the highlight at zero', () => {
    const { h } = setup();
    actSync(() => h.current.setQuery('zzz'));
    actSync(() => h.current.onComboKey(press('ArrowDown').event));
    assert.equal(h.current.active, 0);
    h.unmount();
  });

  test('the highlight returns to the top when the search term changes', () => {
    const { h } = setup();
    actSync(() => h.current.onComboKey(press('ArrowDown').event));
    assert.equal(h.current.active, 1);
    actSync(() => h.current.setQuery('m'));
    assert.equal(h.current.active, 0);
    h.unmount();
  });

  test('enter adds the highlighted option when the list is open', () => {
    const { h, changes } = setup();
    actSync(() => h.current.onComboKey(press('ArrowDown').event));
    const enter = press('Enter');
    actSync(() => h.current.onComboKey(enter.event));
    assert.deepEqual(changes, ['Circe']);
    assert.deepEqual(enter.prevented, [true]);
    h.unmount();
  });

  test('enter with typed text adds that text, with parameters when it contains a space', () => {
    const { h, changes } = setup('', OPTION_GRAMMAR);
    actSync(() => h.current.setQuery('Defence 4'));
    actSync(() => h.current.onComboKey(press('Enter').event));
    assert.deepEqual(changes, ['Defence 4']);
    h.unmount();
  });

  test('enter with unknown typed text shows the notice and changes nothing', () => {
    const { h, changes } = setup();
    actSync(() => h.current.setQuery('Bogus'));
    actSync(() => h.current.onComboKey(press('Enter').event));
    assert.deepEqual(changes, []);
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “Bogus”, or the abbreviation is ambiguous.'
    );
    h.unmount();
  });

  test('enter on an empty closed combobox does nothing', () => {
    const { h, changes } = setup();
    actSync(() => h.current.onComboKey(press('Enter').event));
    assert.deepEqual(changes, []);
    assert.equal(h.current.notice, '');
    h.unmount();
  });

  test('escape closes the list', () => {
    const { h } = setup();
    actSync(() => h.current.setOpen(true));
    actSync(() => h.current.onComboKey(press('Escape').event));
    assert.equal(h.current.open, false);
    h.unmount();
  });

  test('backspace on an empty query removes the last item only', () => {
    const { h, changes } = setup('Circe\nMadrasi');
    actSync(() => h.current.setQuery('x'));
    actSync(() => h.current.onComboKey(press('Backspace').event));
    assert.deepEqual(changes, []);
    actSync(() => h.current.setQuery(''));
    actSync(() => h.current.onComboKey(press('Backspace').event));
    assert.deepEqual(changes, ['Circe']);
    h.unmount();
  });

  test('backspace with no items does nothing', () => {
    const { h, changes } = setup('');
    actSync(() => h.current.onComboKey(press('Backspace').event));
    assert.deepEqual(changes, []);
    h.unmount();
  });

  test('the combobox element is passed to function refs and stored', () => {
    const { h, refCalls } = setup();
    const element = {} as HTMLInputElement;
    h.current.setComboRef(element);
    assert.equal(h.current.comboRef.current, element);
    assert.deepEqual(refCalls, [element]);
    h.unmount();
  });

  test('object refs receive the element too', () => {
    const target = { current: null as HTMLInputElement | null };
    const h = renderHook(() =>
      useKeywordEditor({
        keywords: KEYWORDS,
        grammar: CONDITION_GRAMMAR,
        value: '',
        onChange: () => {},
        inputRef: target
      })
    );
    const element = {} as HTMLInputElement;
    h.current.setComboRef(element);
    assert.equal(target.current, element);
    h.current.setComboRef(null);
    assert.equal(target.current, null);
    h.unmount();
  });

  test('a new grammar re-reads the same text', () => {
    const { h } = setup('Defence', CONDITION_GRAMMAR);
    assert.deepEqual(h.current.items, [{ keyword: null, text: 'Defence' }]);
    h.rerender({ value: 'Defence', grammar: OPTION_GRAMMAR });
    assert.deepEqual(h.current.items, [
      { keyword: 'Defence', text: 'Defence' }
    ]);
    h.unmount();
  });
});
