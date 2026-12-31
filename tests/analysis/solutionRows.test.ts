import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { type ComponentProps, createElement as h } from 'react';

import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';
import { SolutionRows } from '@/modules/analysis/preview/SolutionRows';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs } from '@tests/support/globals';

const move = (text: string): PreviewMove => ({
  text,
  board: parseFEN('8/8/8/8/8/8/8/K6k w - - 0 1')
});
const line = (
  id: number,
  moves: PreviewMove[],
  extra: Partial<SolutionLine> = {}
): SolutionLine => ({
  id,
  key: moves.map(({ text }) => text).join(' '),
  moves,
  variations: [],
  ...extra
});

const played: Array<[string[], number]> = [];

function show(props: Partial<ComponentProps<typeof SolutionRows>>) {
  return render(
    h(SolutionRows, {
      active: true,
      variant: 'solutions',
      label: 'Lines',
      solutions: [],
      limit: 2,
      emptyText: 'Searching…',
      onPlay: (moves, index) =>
        played.push([moves.map(({ text }) => text), index]),
      pieceStyle: 'cburnett',
      lightSquare: '#fff',
      darkSquare: '#000',
      flipped: false,
      ...props
    })
  ).container;
}

const slots = (container: ReturnType<typeof show>) =>
  [...container.querySelectorAll('[data-solution-slot]')].map((slot) => [
    slot.getAttribute('data-solution-slot'),
    slot.textContent
  ]);

describe('solution rows', () => {
  afterEach(() => {
    cleanup();
    restoreStubs();
    played.length = 0;
  });

  test('keep their number of rows and explain an empty list once', () => {
    assert.deepEqual(slots(show({ limit: 3 })), [
      ['1', 'Searching…'],
      ['2', ''],
      ['3', '']
    ]);
  });

  test('an explanation is written in letters, never in piece symbols', () => {
    const text = show({ emptyText: 'No solutions found' }).querySelector(
      '.lineText'
    )!;
    assert.equal(text.textContent, 'No solutions found');
    assert.equal(text.getAttribute('data-native'), 'true');
  });

  test('engine lines stand at their rank, solutions in their order', () => {
    const solutions = [line(3, [move('Kb1')]), line(1, [move('Ka2')])];
    assert.deepEqual(
      slots(show({ variant: 'principal', solutions, limit: 3 })),
      [
        ['1', 'Ka2'],
        ['2', ''],
        ['3', 'Kb1']
      ]
    );
    cleanup();
    assert.deepEqual(slots(show({ solutions })), [
      ['1', 'Kb1'],
      ['2', 'Ka2']
    ]);
  });

  test('a twin is named where it starts', () => {
    const solutions = ['a', 'a', 'b'].map((twin, index) =>
      line(index, [move(`K${index}`)], { twin })
    );
    show({ solutions, limit: 3 });
    assert.deepEqual(
      [...document.querySelectorAll('[title^="Twin"]')].map((label) =>
        label.getAttribute('title')
      ),
      ['Twin a', 'Twin b']
    );
  });

  test('a page shows its own solutions under their own numbers', () => {
    const solutions = [1, 2, 3].map((id) =>
      line(id, [move(`K${id}`)], { twin: 'a' })
    );
    assert.deepEqual(slots(show({ solutions, limit: 2 })), [
      ['1', 'aK1'],
      ['2', 'K2']
    ]);
    cleanup();
    assert.deepEqual(slots(show({ solutions, limit: 2, first: 2 })), [
      ['3', 'K3'],
      ['4', '']
    ]);
  });

  test('each engine line wraps on its own', () => {
    show({
      variant: 'principal',
      solutions: [line(1, [move('Ka2')]), line(2, [move('Kb1')])]
    });
    const pressed = () =>
      [1, 2].map((index) =>
        screen
          .getByRole('button', { name: `Wrap analysis line ${index}` })
          .getAttribute('aria-pressed')
      );
    const toggle = (index: number) =>
      user.click(
        screen.getByRole('button', { name: `Wrap analysis line ${index}` })
      );
    assert.deepEqual(pressed(), ['false', 'false']);
    toggle(2);
    assert.deepEqual(pressed(), ['false', 'true']);
    toggle(1);
    toggle(2);
    assert.deepEqual(pressed(), ['true', 'false']);
  });

  test('a clicked move plays its own line up to that move', () => {
    const solutions = [
      line(1, [move('Ka2'), move('Kg1')]),
      line(2, [move('Kb1'), move('Kg2'), move('Kc1')])
    ];
    show({ solutions });
    user.click(screen.getByRole('button', { name: /Kg2/ }));
    assert.deepEqual(played, [[['Kb1', 'Kg2', 'Kc1'], 1]]);
  });

  test('the title of a row says what can be done with it', () => {
    const variation = { id: 7, text: '1...Kh2', moves: [move('Kh2')] };
    const container = show({
      solutions: [
        line(1, [move('Ka2')], { score: '+0.35' }),
        line(2, [move('Kb1')], { variations: [variation] })
      ]
    });
    const [scored, open] = [
      ...container.querySelectorAll('[data-solution-slot]')
    ];
    assert.deepEqual(
      [scored, open].map((row) => row!.getAttribute('data-solution-slot')),
      ['1', '2']
    );
    assert.equal(
      scored!.querySelector('[aria-label="Evaluation +0.35"]')?.textContent,
      '+0.35'
    );
    assert.equal(open!.querySelector('[aria-label^="Evaluation"]'), null);
    assert.equal(
      open!.querySelector('summary')!.getAttribute('aria-label'),
      'Solution 2, show variations'
    );
    assert.equal(
      open!.querySelector('[aria-label="Variations for solution 2"]')!
        .textContent,
      '1...Kh2'
    );
  });

  test('a move in a variation is played without folding the row', () => {
    const reply = { id: 7, text: '1...Kh2', moves: [move('Kh2')] };
    show({
      solutions: [line(1, [move('Ka2')], { variations: [reply] })]
    });
    let reached = 0;
    const listen = () => void reached++;
    document.addEventListener('click', listen);
    const button = screen.getByRole('button', {
      name: 'Show Kh2 on the board'
    });
    user.click(button);
    assert.deepEqual(played, [[['Ka2', 'Kh2'], 1]]);
    const again = new Event('click', { bubbles: true, cancelable: true });
    actSync(() => (button as unknown as Element).dispatchEvent(again));
    document.removeEventListener('click', listen);
    assert.equal(again.defaultPrevented, true);
    assert.equal(reached, 0);
  });

  test('only the shown move is marked and described', () => {
    show({ solutions: [line(1, [move('Ka2'), move('Kg1')])] });
    const button = (name: string) =>
      screen.getByRole('button', { name: `Show ${name} on the board` });
    const marked = () =>
      ['Ka2', 'Kg1'].map((name) => [
        button(name).getAttribute('data-preview-active'),
        button(name).hasAttribute('aria-describedby')
      ]);
    assert.deepEqual(marked(), [
      ['false', false],
      ['false', false]
    ]);
    user.hover(button('Kg1'));
    assert.deepEqual(marked(), [
      ['false', false],
      ['true', true]
    ]);
  });

  test('a move of a variation is shown from its variation', () => {
    const reply = { id: 7, text: '1...Kh2', moves: [move('Kh2')] };
    show({ solutions: [line(1, [move('Ka2')], { variations: [reply] })] });
    const active = () =>
      [...document.querySelectorAll('[data-preview-active="true"]')].map(
        ({ textContent }) => textContent
      );
    user.hover(screen.getByRole('button', { name: 'Show Kh2 on the board' }));
    assert.deepEqual(active(), ['Kh2']);
    user.hover(screen.getByRole('button', { name: 'Show Ka2 on the board' }));
    assert.deepEqual(active(), ['Ka2']);
  });

  test('wrapping a line hides the shown move and nothing else reacts', () => {
    show({
      variant: 'principal',
      solutions: [line(1, [move('Ka2')]), line(2, [move('Kb1')])]
    });
    user.hover(screen.getByRole('button', { name: 'Show Ka2 on the board' }));
    let reached = 0;
    const listen = () => void reached++;
    document.addEventListener('click', listen);
    user.click(screen.getByRole('button', { name: 'Wrap analysis line 1' }));
    document.removeEventListener('click', listen);
    assert.equal(reached, 0);
    assert.equal(document.querySelector('[data-preview-active="true"]'), null);
  });

  test('a row is styled by its score, its twin and its wrapping', () => {
    show({
      variant: 'principal',
      solutions: [
        line(1, [move('Ka2')], { score: '+0.35' }),
        line(2, [move('Kb1')], { twin: 'b' })
      ]
    });
    user.click(screen.getByRole('button', { name: 'Wrap analysis line 2' }));
    assert.deepEqual(
      [...document.querySelectorAll('[data-solution-row]')].map(
        ({ className }) => className
      ),
      [
        'solutionHeader solutionScored',
        'solutionHeader solutionTwin solutionExpanded'
      ]
    );
  });

  test('moves without a position are written as the solver wrote them', () => {
    const native = (moves: PreviewMove[]) => {
      const container = show({ solutions: [line(1, moves)], limit: 1 });
      const value = container
        .querySelector('.lineText')!
        .getAttribute('data-native');
      cleanup();
      return value;
    };
    const played = { ...move('Ka2'), fen: '8/8/8/8/8/8/8/8 w - - 0 1' };
    assert.deepEqual(
      [
        native([move('Ka2')]),
        native([played]),
        native([move('Ka2'), played]),
        native([played, move('Kg1')])
      ],
      ['true', 'false', 'true', 'false']
    );
  });
});
