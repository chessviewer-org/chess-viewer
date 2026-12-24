import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createEmptyBoard } from 'problemist';
import { parseFEN, symbolCell } from 'problemist/fairy';
import { type ComponentProps, createElement as h } from 'react';

import { setBoardCell } from '@/lib/chess/boardUpdates';
import { BoardTools } from '@/modules/editor/components/BoardTools';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

type Props = ComponentProps<typeof BoardTools>;

const KINGS = parseFEN('8/8/8/3k4/8/3K4/8/8 w - - 0 1');
const BLOCKED = 'Turn off Enforce chess rules to edit the position.';

function show(props: Partial<Props> = {}) {
  const calls: unknown[][] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  render(
    h(BoardTools, {
      board: KINGS,
      tool: null,
      enforcing: false,
      hasProblemSquareReferences: false,
      hasMarks: false,
      onToggleTool: record('tool'),
      onMirror: record('mirror'),
      onRotate: record('rotate'),
      onShift: record('shift'),
      onSwap: () => calls.push(['swap']),
      onReverse: () => calls.push(['reverse']),
      onClearMarks: () => calls.push(['clear']),
      ...props
    })
  );
  return calls;
}

const buttons = () =>
  screen
    .getAllByRole('button')
    .map((button) => [
      button.textContent,
      button.disabled,
      button.getAttribute('title')
    ]);

describe('the board tools', () => {
  afterEach(cleanup);

  test('explain themselves and are all available while editing freely', () => {
    show({ hasMarks: true });
    assert.deepEqual(buttons(), [
      [
        'Erase',
        false,
        'Activate an occupied square to remove its piece. Press Escape to stop.'
      ],
      ['Highlight', false, 'Activate a square to toggle its highlight.'],
      [
        'Arrow',
        false,
        'Drag between squares or choose the start and end separately. Repeat to remove an arrow. Right-drag also draws without this tool.'
      ],
      [
        'Clear marks',
        false,
        'Remove every highlight and arrow from the board.'
      ],
      ['Mirror', false, 'Reflect the diagram across an axis.'],
      ['Rotate', false, 'Rotate the diagram around the centre.'],
      ['Shift', false, 'Shift one square from White’s perspective.'],
      ['Colours', false, 'Exchange white and black pieces.']
    ]);
  });

  test('that edit the position are blocked while the rules are enforced', () => {
    show({ enforcing: true });
    assert.deepEqual(
      buttons().map(([name, disabled, title]) => [
        name,
        disabled,
        title === BLOCKED
      ]),
      [
        ['Erase', true, true],
        ['Highlight', false, false],
        ['Arrow', false, false],
        ['Clear marks', true, false],
        ['Mirror', true, true],
        ['Rotate', true, true],
        ['Shift', true, true],
        ['Colours', true, true]
      ]
    );
  });

  test('show which one is active and report what was chosen', () => {
    const calls = show({ tool: 'arrow', hasMarks: true });
    assert.deepEqual(
      ['Erase', 'Highlight', 'Arrow'].map((name) =>
        screen.getByRole('button', { name }).getAttribute('aria-pressed')
      ),
      ['false', 'false', 'true']
    );
    user.click(screen.getByRole('button', { name: 'Highlight' }));
    user.click(screen.getByRole('button', { name: 'Clear marks' }));
    assert.deepEqual(calls, [['tool', 'highlight'], ['clear']]);
  });

  test('say why a shift is not possible', () => {
    show({ board: parseFEN('8/8/8/8/8/8/8/K6k w - - 0 1') });
    user.click(screen.getByRole('button', { name: 'Shift' }));
    assert.deepEqual(
      screen
        .getAllByRole('menuitem')
        .slice(1, 3)
        .map((item) => [item.disabled, item.getAttribute('title')]),
      [
        [true, 'A piece or diagram symbol would leave the board.'],
        [false, 'Shift the diagram one square up.']
      ]
    );
  });

  test('count the pieces and mention neutral ones only when present', () => {
    const spoken = () =>
      screen
        .getByRole('region', { name: 'Board tools' })
        .textContent.match(/\d+ white.*?pieces/)?.[0];
    show();
    assert.equal(spoken(), '1 white, 1 black pieces');
    cleanup();
    show({
      board: setBoardCell(createEmptyBoard(), 0, 0, symbolCell('n', 'K', 0))
    });
    assert.equal(spoken(), '0 white, 0 black, 1 neutral pieces');
  });

  test('warn about square references in the problem text', () => {
    const warned = () =>
      screen
        .getByRole('region', { name: 'Board tools' })
        .textContent.includes('Review any square references');
    show();
    assert.equal(warned(), false);
    cleanup();
    show({ hasProblemSquareReferences: true });
    assert.equal(warned(), true);
  });
});
