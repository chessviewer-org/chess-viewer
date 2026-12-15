import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  availablePositionRights,
  positionDetailsMetadata,
  readPositionDetails
} from '@/components/interactions/Editor/positionDetails';
import { parseFEN } from '@/shared/utils/fenParser';

describe('Position Details', () => {
  test('offers only rook and pawn rights supported by the board and side to move', () => {
    const fen = '4k2r/8/8/3p4/4P3/8/8/R3K3 w - d6 7 23';
    const board = parseFEN(fen);
    assert.deepEqual(availablePositionRights(board, 'w'), {
      castling: 'Qk',
      enPassant: ['d6']
    });
    assert.deepEqual(availablePositionRights(board, 'b'), {
      castling: 'Qk',
      enPassant: ['e3']
    });
    assert.equal(
      positionDetailsMetadata(
        board,
        readPositionDetails(fen),
        'b',
        'KQk',
        'd6'
      ),
      'b Qk - 7 23'
    );
  });

  test('retains the move counters in a Popeye diagram', () => {
    const fen =
      'BeginProblem\nStipulation h#2\nRemark ChessViewerFEN b - - 3 17\nPieces White Ke1 Black Ke8\nEndProblem';
    const current = readPositionDetails(fen);
    assert.equal(current.composition, true);
    assert.equal(current.turn, 'b');
    assert.equal(
      positionDetailsMetadata(parseFEN(fen), current, 'w', '-', '-'),
      'w - - 3 17'
    );
  });
});
