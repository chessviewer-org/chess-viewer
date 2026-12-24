import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createEmptyBoard } from 'problemist';

import { setBoardCell } from '@/lib/chess/boardUpdates';
import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';
import {
  moveAt,
  moveTokens,
  solutionSequence
} from '@/modules/analysis/preview/lines';
import { describePositionEdit } from '@/modules/analysis/tree/notes';

const empty = createEmptyBoard();
const at = (col: number) => setBoardCell(empty, 0, col, 'K');
const move = (text: string, from: number, to: number): PreviewMove => ({
  text,
  board: at(to),
  animation: { before: at(from), motions: [] }
});

describe('the text of a line', () => {
  const texts = (text: string, moves: readonly PreviewMove[]) =>
    moveTokens(text, moves).map((part) => [part.text, part.moveIndex]);
  const a = move('Ka1', 0, 1);
  const b = move('Kb1', 1, 2);

  test('is cut into its moves and everything between them', () => {
    const parts = moveTokens('1.Ka1! Kb1 #', [a, b]);
    assert.deepEqual(parts, [
      { key: 'text:1.', text: '1.' },
      { key: 'move:1.Ka1', text: 'Ka1', move: a, moveIndex: 0 },
      { key: 'text:1.Ka1! ', text: '! ' },
      { key: 'move:1.Ka1! Kb1', text: 'Kb1', move: b, moveIndex: 1 },
      { key: 'tail:1.Ka1! Kb1 #', text: ' #' }
    ]);
  });

  test('may begin and end with a move and hold them side by side', () => {
    assert.deepEqual(texts('Ka1Kb1', [a, b]), [
      ['Ka1', 0],
      ['Kb1', 1]
    ]);
  });

  test('gives a repeated move its own place and skips one it lacks', () => {
    const again = move('Ka1', 2, 3);
    assert.deepEqual(texts('Ka1 Ka1', [a, b, again]), [
      ['Ka1', 0],
      [' ', undefined],
      ['Ka1', 2]
    ]);
    assert.deepEqual(texts('mate', [a]), [['mate', undefined]]);
    assert.deepEqual(texts('', []), []);
  });
});

describe('the moves that lead to a variation', () => {
  const line = (
    moves: PreviewMove[],
    variations: PreviewMove[][] = []
  ): SolutionLine => ({
    id: 7,
    key: 'key',
    moves,
    variations: variations.map((list, id) => ({ id, text: '', moves: list }))
  });

  test('are found once even when the position repeats', () => {
    const there = move('there', 1, 2);
    const back = move('back', 2, 1);
    const last = [move('last', 1, 5)];
    assert.deepEqual(solutionSequence(line([there, back], [last]), last), [
      there,
      back,
      ...last
    ]);
  });

  test('a move is found by its solution, variation and number', () => {
    const main = move('main', 0, 1);
    const reply = move('reply', 1, 2);
    const solutions = [line([main], [[reply]])];
    const find = (
      solutionId: number,
      moveIndex: number,
      variationId?: number
    ) =>
      moveAt(solutions, {
        solutionId,
        moveIndex,
        ...(variationId === undefined ? {} : { variationId })
      });
    assert.equal(find(7, 0), main);
    assert.equal(find(7, 0, 0), reply);
    assert.equal(find(7, 1), undefined);
    assert.equal(find(7, 0, 9), undefined);
    assert.equal(find(8, 0), undefined);
  });
});

describe('the note of a position edit', () => {
  test('lists every changed square from corner to corner', () => {
    const after = setBoardCell(setBoardCell(empty, 0, 0, 'K'), 7, 7, 'q');
    const before = setBoardCell(empty, 7, 7, 'R');
    assert.deepEqual(describePositionEdit(before, after), {
      kind: 'position',
      text: 'Position edited',
      description: 'a8: empty → white king; h1: white rook → black queen'
    });
  });

  test('needs only one changed square', () => {
    assert.deepEqual(describePositionEdit(empty, at(7)), {
      kind: 'position',
      text: 'Position edited',
      description: 'h8: empty → white king'
    });
  });

  test('says so when only the settings changed', () => {
    assert.deepEqual(describePositionEdit(at(3), at(3)), {
      kind: 'position',
      text: 'Position settings',
      description: 'Side to move, castling rights, or problem settings changed.'
    });
  });
});
