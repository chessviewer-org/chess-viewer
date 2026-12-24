import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';

import {
  type PieceImageRequest,
  requestedPieceMap
} from '@/lib/pieces/pieceRequest';

const BASE = [
  'bB',
  'bK',
  'bN',
  'bP',
  'bQ',
  'bR',
  'wB',
  'wK',
  'wN',
  'wP',
  'wQ',
  'wR'
];
const problem = (white: string, black = 'Kh8') =>
  [
    'BeginProblem',
    `Pieces White ${white}`,
    `Pieces Black ${black}`,
    'EndProblem'
  ].join('\n');

const extra = (request: PieceImageRequest) =>
  Object.fromEntries(
    Object.entries(requestedPieceMap(request)).filter(
      ([key, source]) => !BASE.includes(key) || source !== ''
    )
  );

describe('piece images to request', () => {
  test('the twelve chess pieces are always asked for, in order', () => {
    for (const request of [{}, { positions: '8/8/8/8/8/8/8/8 w - - 0 1' }])
      assert.deepEqual(Object.entries(requestedPieceMap(request)), [
        ...BASE.map((key) => [key, ''])
      ]);
  });

  test('fairy pieces come from every position or from the board', () => {
    const rider = problem('Ka1 Gb1');
    assert.deepEqual(extra({ positions: rider }), { wQ180: '' });
    assert.deepEqual(extra({ positions: [rider, problem('Ka1', 'Kh8 Gb8')] }), {
      bQ180: '',
      wQ180: ''
    });
    assert.deepEqual(extra({ board: parseFEN(rider) }), { wQ180: '' });
    assert.deepEqual(extra({ positions: ['broken', rider] }), { wQ180: '' });
    const sorted = Object.keys(requestedPieceMap({ positions: rider }));
    assert.deepEqual(sorted, [...sorted].sort());
  });

  test('a named piece without a drawing borrows one', () => {
    const named = problem('Ka1 NAd4');
    const [key, source] = Object.entries(extra({ positions: named }))[0]!;
    assert.equal(key, 'w@NA');
    const [, chosen] = Object.entries(
      extra({ selectedPiece: parseFEN(named)[4]![3]! })
    )[0]!;
    assert.equal(chosen, source);
    assert.deepEqual(
      extra({
        positions: named,
        selectedPiece: parseFEN(problem('Ka1', 'Kh8 NAd4'))[4]![3]!
      }),
      { 'b@NA': source.replace(/^w/, 'b'), 'w@NA': source }
    );
  });

  test('the piece in hand is added to the board', () => {
    assert.deepEqual(extra({ selectedPiece: 'Q' }), {});
    assert.deepEqual(extra({ selectedPiece: null }), {});
    const [rider] = parseFEN(problem('Ka1 Gb1'))[7]!.slice(1);
    assert.deepEqual(extra({ selectedPiece: rider! }), { wQ180: '' });
  });
});
