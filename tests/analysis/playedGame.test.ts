import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { createElement as h } from 'react';

import { analysisBoardMove } from '@/modules/analysis/tree/editorMoves';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import { currentNode, playedGame } from '@/modules/analysis/tree/nodes';
import {
  createAnalysisTree,
  selectAnalysisNode,
  syncAnalysisPosition
} from '@/modules/analysis/tree/operations';
import { turnBefore } from '@/modules/analysis/tree/presentation';
import { MoveHistory } from '@/modules/analysis/tree/view/MoveHistory';
import { useInteractiveBoard } from '@/modules/editor/hooks/useInteractiveBoard';

import { actSync, renderHook } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

import { branchedGame, playEditor, snapshot } from './analysisFixtures';

const square = (name: string): [number, number] => [
  8 - Number(name[1]),
  name.charCodeAt(0) - 97
];
const problem = (stipulation: string, white: string, black: string) =>
  `BeginProblem\nStipulation ${stipulation}\nPieces White ${white}\nPieces Black ${black}\nEndProblem`;

function board(fen: string, variant: 'standard' | 'fairy') {
  localStorage.clear();
  const handle = renderHook(
    (p: { fen: string }) => useInteractiveBoard(p.fen, undefined, variant),
    { fen }
  );
  const drag = (...moves: string[]) => {
    for (const move of moves) {
      const from = square(move.slice(0, 2));
      const to = square(move.slice(2, 4));
      const piece = handle.current.board[from[0]]![from[1]]!;
      actSync(
        () => void handle.current.handlePieceDrop(piece, ...from, ...to, false)
      );
    }
  };
  return { handle, drag };
}

const written = (history: AnalysisTree) => {
  const { root, tree } = playedGame(history);
  const moves: string[] = [];
  for (
    let [id] = tree.nodes[root]!.children;
    id !== undefined;
    [id] = tree.nodes[id]!.children
  ) {
    const { slot, number } = turnBefore(tree, tree.nodes[id]!);
    moves.push(
      `${number}${slot === 'first' ? '.' : '…'}${tree.nodes[id]!.note.text}`
    );
  }
  return moves;
};

describe('the moves played on the board', () => {
  afterEach(cleanup);

  for (const [name, variant, fen, moves, expected] of [
    [
      'White begins',
      'standard',
      STARTING_FEN,
      ['e2e4', 'e7e5', 'g1f3'],
      ['1.e4', '1…e5', '2.Nf3']
    ],
    [
      'Black begins',
      'standard',
      STARTING_FEN,
      ['e7e5', 'e2e4', 'b8c6'],
      ['1…e5', '2.e4', '2…Nc6']
    ],
    [
      'Black begins a helpmate',
      'fairy',
      problem('h#2', 'Kb4 Rg8 Bh6', 'Kb7 Pe6 Pg6'),
      ['b7a6', 'b4c5', 'a6a5', 'g8a8'],
      ['1.Kb7-a6', '1…Kb4-c5', '2.Ka6-a5', '2…Rg8-a8 #']
    ],
    [
      'a grasshopper hops',
      'fairy',
      problem('#2', 'Kf6 Gb2 Pc3', 'Kh8 Pa7'),
      ['b2d4', 'a7a5', 'f6f7'],
      ['1.Gb2-d4', '1…a7-a5', '2.Kf6-f7']
    ],
    [
      'an illegal move begins a new position',
      'standard',
      STARTING_FEN,
      ['e2e4', 'a8a3', 'g1f3', 'g8f6'],
      ['1.Nf3', '1…Nf6']
    ],
    [
      'a second move by one side begins a new position',
      'standard',
      STARTING_FEN,
      ['e2e4', 'd2d4', 'e7e5'],
      ['1…e5']
    ]
  ] as const)
    test(`${name} (${variant})`, () => {
      const { handle, drag } = board(fen, variant);
      drag(...moves);
      assert.deepEqual(written(handle.current.tree), expected);
      handle.unmount();
    });

  test('pieces set, taken off or typed are no moves, and undo brings the game back', () => {
    for (const variant of ['standard', 'fairy'] as const) {
      const { handle, drag } = board(STARTING_FEN, variant);
      drag('e2e4', 'e7e5');
      const game =
        variant === 'fairy' ? ['1.e2-e4', '1…e7-e5'] : ['1.e4', '1…e5'];
      const changes = [
        () =>
          void handle.current.handlePieceDrop(
            'Q',
            undefined,
            undefined,
            4,
            0,
            true
          ),
        () => handle.current.handlePieceRemove(0, 0),
        () => handle.current.syncFromFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1')
      ];
      for (const change of changes) {
        assert.deepEqual(written(handle.current.tree), game);
        actSync(change);
        assert.deepEqual(written(handle.current.tree), []);
        actSync(() => handle.current.undo());
      }
      assert.deepEqual(written(handle.current.tree), game);
      handle.unmount();
    }
  });

  test('only the first move may be made by either side', () => {
    const position = snapshot(STARTING_FEN);
    const kind = (opening: boolean) =>
      analysisBoardMove(position, square('e7'), square('e5'), opening)?.note
        .kind;
    assert.deepEqual([kind(true), kind(false)], ['move', 'edit']);
    assert.equal(
      analysisBoardMove(position, square('e7'), square('e4'), true)?.note.kind,
      'edit'
    );
  });

  test('a side line begun by an edit stays out of the game', () => {
    const { tree, e4, e5, c5 } = branchedGame();
    const edited = selectAnalysisNode(
      playEditor(selectAnalysisNode(tree, e4), square('d2'), square('d4')),
      e4
    );
    assert.equal(edited.nodes[e4]!.children.length, 3);
    const game = playedGame(edited);
    assert.equal(game.root, 0);
    assert.deepEqual(game.tree.nodes[e4]!.children, [e5, c5]);
    assert.equal(Object.keys(game.tree.nodes).length, 6);
  });

  test('the panel names the list, steps back over an edit and forward again', () => {
    let tree = playEditor(
      createAnalysisTree(snapshot(STARTING_FEN)),
      square('e2'),
      square('e4')
    );
    const e4 = tree.current;
    tree = syncAnalysisPosition(
      tree,
      snapshot('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1')
    );
    const typed = tree.current;
    const selected: number[] = [];
    const show = (shown: AnalysisTree) =>
      h(MoveHistory, {
        active: true,
        tree: shown,
        onSelect: (id: number) => void selected.push(id),
        onEdit: () => {},
        canRestore: false,
        onRestore: () => {}
      });
    const view = render(show(tree));
    const button = (name: string) =>
      screen.getByRole('button', { name }) as unknown as HTMLButtonElement;
    assert.equal(
      screen.queryByRole('heading', { name: 'Moves and variations' }),
      null
    );
    assert.equal(document.querySelectorAll('[data-analysis-node]').length, 0);
    assert.equal(button('Go to starting position').disabled, true);
    assert.equal(button('Go to end of main line').disabled, true);
    user.click(button('Previous move'));
    view.rerender(show(selectAnalysisNode(tree, e4)));
    assert.notEqual(
      screen.queryByRole('heading', { name: 'Moves and variations' }),
      null
    );
    user.click(button('Next move'));
    assert.deepEqual(selected, [e4, typed]);
    tree = playEditor(tree, square('e2'), square('e4'));
    view.rerender(show(tree));
    user.click(button('Go to starting position'));
    assert.equal(selected.at(-1), typed);
    assert.equal(currentNode(tree).note.text, 'e4');
  });
});
