import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { PopeyeMove } from 'problemist/popeye';

import { moveBoardCell } from '@/lib/chess/boardUpdates';
import { currentNode, playedGame } from '@/modules/analysis/tree/nodes';
import {
  createAnalysisTree,
  playAnalysisLine
} from '@/modules/analysis/tree/operations';
import { turnBefore } from '@/modules/analysis/tree/presentation';
import {
  awaitsReply,
  isTurnOpen,
  moverOf,
  passTurn
} from '@/modules/analysis/tree/turns';

import { snapshot } from './analysisFixtures';

const index = (square: string) =>
  (8 - Number(square[1])) * 8 + square.charCodeAt(0) - 97;

function solved(stipulation: string, line: string[], option = '') {
  const position = snapshot(
    `BeginProblem\nStipulation ${stipulation}\n${option}Pieces White Ka1 Rb1\nPieces Black Kh8 Rg8\nPieces Neutral Rd4\nEndProblem`
  );
  let { board } = position;
  const moves = line.map((text): PopeyeMove => {
    const [from, to] = [index(text.slice(0, 2)), index(text.slice(2))];
    const before = board;
    board = moveBoardCell(
      board,
      Math.floor(from / 8),
      from % 8,
      Math.floor(to / 8),
      to % 8
    );
    return {
      text,
      board,
      animation: { before, motions: [] },
      intent: { from, to, capture: -1, via: -1, exchange: false }
    };
  });
  return playAnalysisLine(createAnalysisTree(position), moves, line.length - 1);
}

const numbers = (tree: ReturnType<typeof solved>) =>
  Object.values(playedGame(tree).tree.nodes)
    .slice(1)
    .map((node) => {
      const { number, slot } = turnBefore(tree, node);
      return `${number}${slot === 'first' ? '.' : '…'}`;
    });

const WHITE = ['a1a2', 'h8h7', 'a2a3'];
const BLACK = ['h8h7', 'a1a2', 'h7h6'];

describe('numbers as Popeye writes them', () => {
  test('the start counts as move one and the numbers are kept', () => {
    const tree = solved('#2', WHITE);
    assert.deepEqual(turnBefore(tree, tree.nodes[0]!), {
      number: 1,
      slot: 'first'
    });
    const node = currentNode(tree);
    assert.equal(turnBefore(tree, node), turnBefore(tree, node));
  });

  for (const [stipulation, line, expected, option] of [
    ['#2', WHITE, ['1.', '1…', '2.']],
    ['s#2', WHITE, ['1.', '1…', '2.']],
    ['h#2', BLACK, ['1.', '1…', '2.']],
    ['h=2', BLACK, ['1.', '1…', '2.']],
    ['h#2.5', WHITE, ['1…', '2.', '2…']],
    ['hs#2', WHITE, ['1.', '1…', '2.']],
    ['hr#2', WHITE, ['1.', '1…', '2.']],
    ['ser-h#2', ['h8h7', 'h7h6', 'a1a2'], ['1.', '2.', '2…']],
    ['ser-#2', ['a1a2', 'a2a3'], ['1.', '2.']],
    ['h#2', WHITE, ['1.', '1…', '2.'], 'Option WhiteToPlay\n'],
    ['#2', BLACK, ['1.', '1…', '2.'], 'Option HalfDuplex\n'],
    ['#2', ['a1a2', 'd4d5', 'a2a3'], ['1.', '1…', '2.']]
  ] as const)
    test(`${option?.trim() ?? ''} ${stipulation} ${line.join(' ')}`, () => {
      assert.deepEqual(
        numbers(solved(stipulation, [...line], option)),
        expected
      );
    });

  test('every move hands the turn over and Black completes the number', () => {
    const fens = (line: string[]) =>
      currentNode(solved('#2', line)).position.metadata.fenMetadata;
    assert.equal(fens(['a1a2']), 'b - - 1 1');
    assert.equal(fens(['a1a2', 'h8h7']), 'w - - 2 2');
  });

  describe('the record after a Popeye move', () => {
    const after = (fen: string, from: string, to: string, capture = -1) => {
      const before = snapshot(fen);
      const [start, end] = [index(from), index(to)];
      return passTurn(before, {
        text: '',
        board: moveBoardCell(
          before.board,
          start >> 3,
          start % 8,
          end >> 3,
          end % 8
        ),
        animation: { before: before.board, motions: [] },
        intent: { from: start, to: end, capture, via: -1, exchange: false }
      }).fenMetadata;
    };
    const HOME = 'r3k2r/3p4/8/8/8/8/P3P3/R3K2R';

    for (const [turn, from, to, expected] of [
      ['w KQkq - 4 9', 'e1', 'd1', 'b kq - 5 9'],
      ['w KQkq - 4 9', 'h1', 'g1', 'b Qkq - 5 9'],
      ['w KQkq - 4 9', 'a1', 'b1', 'b Kkq - 5 9'],
      ['b KQkq - 4 9', 'e8', 'f8', 'w KQ - 5 10'],
      ['b KQkq - 4 9', 'a8', 'b8', 'w KQk - 5 10'],
      ['b KQkq - 4 9', 'h8', 'g8', 'w KQq - 5 10'],
      ['w KQkq d6 4 9', 'e2', 'e4', 'b KQkq e3 0 9'],
      ['w KQkq - 4 9', 'e2', 'e3', 'b KQkq - 0 9'],
      ['b KQkq - 4 9', 'd7', 'd5', 'w KQkq d6 0 10']
    ] as const)
      test(`${turn} after ${from}${to}`, () => {
        assert.equal(after(`${HOME} ${turn}`, from, to), expected);
      });

    test('a capture on a8 counts as one', () => {
      assert.equal(after(`${HOME} w KQkq - 4 9`, 'a1', 'a8', 0), 'b Kk - 0 9');
    });

    test('a right without a home square is dropped', () => {
      const before = snapshot(`${HOME} w KQkq - 4 9`);
      before.metadata = {
        ...before.metadata,
        fenMetadata: 'w KHq - 4 9'
      };
      const move = { text: 'e4', board: before.board };
      assert.equal(passTurn(before, move).fenMetadata, 'b Kq - 5 9');
    });

    test('a move known only by its board passes the turn', () => {
      const before = snapshot(`${HOME} w KQkq - 4 9`);
      const move = { text: 'e4', board: before.board };
      assert.equal(moverOf(before.board, move), undefined);
      assert.equal(moverOf(before.board, undefined), undefined);
      assert.equal(passTurn(before, move).fenMetadata, 'b KQkq - 5 9');
    });

    test('a capture starts the count of quiet moves again', () => {
      assert.equal(after(`${HOME} w KQkq - 4 9`, 'h1', 'h8', 7), 'b Qq - 0 9');
    });
  });

  test('only a check in the middle of a move pair waits for the reply', () => {
    const waits = (
      kind: 'move' | 'edit',
      stipulation: string,
      ...lines: string[]
    ) =>
      awaitsReply({
        note: { kind, text: '', description: '' },
        position: snapshot(
          [
            'BeginProblem',
            `Stipulation ${stipulation}`,
            ...lines,
            'EndProblem'
          ].join('\n')
        )
      });
    const CHECK = ['Pieces White Ka1 Rh1', 'Pieces Black Kh8'];
    const black = 'Remark ChessViewerFEN b - - 0 1';
    const white = 'Remark ChessViewerFEN w - - 0 1';
    assert.equal(waits('move', '#2', black, ...CHECK), true);
    assert.equal(waits('edit', '#2', black, ...CHECK), false);
    assert.equal(waits('move', 'h#2', black, ...CHECK), false);
    assert.equal(waits('move', '#2', white, ...CHECK), false);
    assert.equal(
      waits('move', '#2', black, 'Condition Circe', ...CHECK),
      false
    );
    assert.equal(
      waits('move', '#2', black, 'Pieces White Ka1 Rg1', 'Pieces Black Kh8'),
      false
    );
  });

  test('either side may begin, afterwards only a series leaves the turn open', () => {
    const open = (stipulation: string, line: string[]) =>
      isTurnOpen(currentNode(solved(stipulation, line)));
    assert.equal(open('h#2', []), true);
    assert.equal(open('h#2', ['h8h7']), false);
    assert.equal(open('ser-h#2', ['h8h7']), true);
  });
});
