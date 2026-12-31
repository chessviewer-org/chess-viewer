import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { PopeyeMove } from 'problemist/popeye';

import {
  analysisBoardMove,
  promotionMoves
} from '@/modules/analysis/tree/editorMoves';
import {
  inPopeyeNotation,
  withMate
} from '@/modules/analysis/tree/popeyeNotation';

import { snapshot } from './analysisFixtures';

const at = (square: string): [number, number] => [
  8 - Number(square[1]),
  square.charCodeAt(0) - 97
];

function written(fen: string, from: string, to: string) {
  const position = snapshot(fen);
  const outcome = analysisBoardMove(position, at(from), at(to))!;
  return inPopeyeNotation(position.board, outcome, at(from), at(to));
}

describe('board moves in the notation of Popeye', () => {
  for (const [fen, from, to, text, capture] of [
    ['7k/8/8/8/8/8/4P3/K7 w - - 0 1', 'e2', 'e4', 'e2-e4', -1],
    ['7k/8/8/8/8/8/8/KN6 w - - 0 1', 'b1', 'c3', 'Sb1-c3', -1],
    ['7k/8/8/8/8/2p5/8/KN6 w - - 0 1', 'b1', 'c3', 'Sb1*c3', 42],
    ['7k/8/8/8/8/8/6R1/K7 w - - 0 1', 'g2', 'h2', 'Rg2-h2 +', -1],
    ['k7/8/1K6/8/8/8/8/7R w - - 0 1', 'h1', 'h8', 'Rh1-h8 #', -1],
    ['4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1', 'g1', '0-0', -1],
    ['4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', 'e1', 'c1', '0-0-0', -1],
    ['7k/8/8/3pP3/8/8/8/K7 w - d6 0 1', 'e5', 'd6', 'e5*d6 ep.', 27],
    ['k7/8/8/8/8/8/8/n6K b - - 0 1', 'a1', 'b3', 'Sa1-b3', -1]
  ] as const)
    test(text, () => {
      const { note, preview, position } = written(fen, from, to);
      assert.equal(note.text, text);
      assert.equal(note.description, `Played ${text}`);
      assert.equal(note.move, preview);
      assert.equal(preview.fen, undefined);
      assert.equal(preview.board, position.board);
      const [a, b] = [at(from), at(to)];
      assert.deepEqual((preview as unknown as { intent: object }).intent, {
        from: a[0] * 8 + a[1],
        to: b[0] * 8 + b[1],
        capture,
        via: -1,
        exchange: false
      });
    });

  test('a promoted knight is written as S', () => {
    const position = snapshot('7k/P7/8/8/8/8/8/K7 w - - 0 1');
    assert.deepEqual(
      promotionMoves(position, at('a7'), at('a8')).map(
        (outcome) =>
          inPopeyeNotation(position.board, outcome, at('a7'), at('a8')).note
            .text
      ),
      ['a7-a8=Q +', 'a7-a8=R +', 'a7-a8=B', 'a7-a8=S']
    );
  });

  test('an edit is left as it is', () => {
    const position = snapshot('7k/8/8/8/8/8/8/K7 w - - 0 1');
    const edit = analysisBoardMove(position, at('a1'), at('d4'))!;
    assert.equal(
      inPopeyeNotation(position.board, edit, at('a1'), at('d4')),
      edit
    );
  });
});

describe('a check that ends the game', () => {
  const MATE = '7k/6Q1/5K2/8/8/8/8/8 b - - 1 1';
  const problem = (extra: string, white = 'Kf6 Qg7') =>
    `BeginProblem\n${extra}Remark ChessViewerFEN b - - 1 1\nPieces White ${white}\nPieces Black Kh8\nEndProblem`;
  for (const [name, next, text, expected] of [
    ['mate', MATE, 'Qg2-g7 +', 'Qg2-g7 #'],
    ['mate in a problem', problem(''), 'Qg2-g7 +', 'Qg2-g7 #'],
    ['check', '7k/8/5K2/8/8/8/7Q/8 b - - 1 1', 'Qg2-h2 +', 'Qg2-h2 +'],
    ['stalemate', '7k/5Q2/5K2/8/8/8/8/8 b - - 1 1', 'Qg2-f7', 'Qg2-f7'],
    ['a condition', problem('Condition Circe\n'), 'Qg2-g7 +', 'Qg2-g7 +'],
    ['a fairy piece', problem('', 'Kf6 Qg7 Ga1'), 'Qg2-g7 +', 'Qg2-g7 +']
  ] as const)
    test(`${name}: ${expected}`, () => {
      const move = { text, board: snapshot(next).board } as PopeyeMove;
      const marked = withMate(move, next);
      assert.equal(marked.text, expected);
      assert.equal(marked === move, text === expected);
    });
});
