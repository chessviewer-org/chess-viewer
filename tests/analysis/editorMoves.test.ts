import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { analysisBoardMove } from '@/modules/analysis/tree/editorMoves';

import { snapshot } from './analysisFixtures';

describe('moving a piece in the analysis board', () => {
  const position = snapshot('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  const move = (from: [number, number], to: [number, number]) =>
    analysisBoardMove(position, from, to);

  test('needs a piece and another square', () => {
    assert.equal(move([4, 4], [3, 4]), null);
    assert.equal(move([9, 0], [3, 4]), null);
    assert.equal(move([7, 0], [7, 0]), null);
  });

  test('along a rank or a file is a real move', () => {
    assert.equal(move([7, 0], [7, 2])?.note.text, 'Rc1');
    assert.equal(move([7, 0], [4, 0])?.note.text, 'Ra4');
  });

  test('that the rules forbid is an edit and is animated as well', () => {
    const edit = move([7, 0], [3, 4]);
    assert.equal(edit?.note.kind, 'edit');
    assert.equal(edit.preview.text, 'White rook a1–e5');
    assert.deepEqual(edit.preview.animation?.before, position.board);
    assert.equal(edit.position.board[3]![4], 'R');
  });
});
