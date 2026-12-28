import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  arrowOutline,
  BRUSHES,
  hasMarks,
  isBoardMarks,
  marksText,
  NO_MARKS,
  parseMarks
} from '@/modules/board/boardMarks';

const rounded = (points: ReadonlyArray<readonly [number, number]>) =>
  points.map((point) => point.map((value) => Number(value.toFixed(3))));

describe('the outline of an arrow', () => {
  test('is a shaft and a head that points at the target centre', () => {
    assert.deepEqual(rounded(arrowOutline([6, 4], [4, 4], false)), [
      [4.5, 4.5],
      [4.7, 4.82],
      [4.575, 4.82],
      [4.575, 6.38],
      [4.425, 6.38],
      [4.425, 4.82],
      [4.3, 4.82]
    ]);
  });

  test('turns half a circle with the board', () => {
    const upright = arrowOutline([7, 0], [3, 3], false);
    const turned = arrowOutline([7, 0], [3, 3], true);
    assert.deepEqual(
      rounded(turned),
      rounded(upright.map(([x, y]) => [8 - x, 8 - y] as const))
    );
  });
});

describe('marks read from storage', () => {
  const shape = { from: [6, 4], to: [4, 4], brush: 'green' };
  const highlight = { square: [0, 7], brush: 'yellow' };
  const accepts = (shapes: unknown, highlights: unknown = []) =>
    isBoardMarks({ shapes, highlights });

  test('are accepted with every brush, on every corner', () => {
    assert.equal(isBoardMarks(NO_MARKS), true);
    for (const brush of BRUSHES)
      assert.equal(
        accepts([{ ...shape, brush, pinned: true }], [{ ...highlight, brush }]),
        true,
        brush
      );
    for (const square of [
      [0, 0],
      [0, 7],
      [7, 0],
      [7, 7]
    ])
      assert.equal(accepts([{ ...shape, from: square, to: square }]), true);
  });

  test('are refused when anything in them is not a mark', () => {
    for (const value of [null, [], 'marks', {}, { shapes: [] }])
      assert.equal(isBoardMarks(value), false, JSON.stringify(value));
    assert.equal(accepts({}), false);
    assert.equal(accepts([], {}), false);
    assert.equal(accepts([shape, null]), false);
    assert.equal(accepts([], [highlight, null]), false);
    for (const square of [
      [8, 0],
      [0, 8],
      [-1, 0],
      [0.5, 0],
      ['1', 0],
      [1],
      [1, 2, 3],
      null
    ]) {
      const shown = JSON.stringify(square);
      assert.equal(accepts([{ ...shape, from: square }]), false, shown);
      assert.equal(accepts([{ ...shape, to: square }]), false, shown);
      assert.equal(accepts([], [{ ...highlight, square }]), false, shown);
    }
    for (const brush of ['"/><script>', 'toString', undefined]) {
      assert.equal(accepts([{ ...shape, brush }]), false);
      assert.equal(accepts([], [{ ...highlight, brush }]), false);
    }
  });

  test('count as present when there is a shape or a highlight', () => {
    const arrow = { from: [6, 4], to: [4, 4], brush: 'green' } as const;
    const square = { square: [0, 7], brush: 'yellow' } as const;
    assert.deepEqual(
      [
        NO_MARKS,
        { shapes: [arrow], highlights: [] },
        { shapes: [], highlights: [square] }
      ].map(hasMarks),
      [false, true, true]
    );
  });
});

describe('marks as text', () => {
  const TEXT = 'e4=yellow a8=red a1h8=green h1a8=blue';

  test('writes and reads squares and arrows', () => {
    const marks = parseMarks(TEXT);
    assert.deepEqual(marks, {
      highlights: [
        { square: [4, 4], brush: 'yellow' },
        { square: [0, 0], brush: 'red' }
      ],
      shapes: [
        { from: [7, 0], to: [0, 7], brush: 'green', pinned: true },
        { from: [7, 7], to: [0, 0], brush: 'blue', pinned: true }
      ]
    });
    assert.equal(marksText(marks), TEXT);
    assert.equal(marksText(NO_MARKS), '');
  });

  test('skips anything that is not a mark', () => {
    assert.deepEqual(
      parseMarks('e9=red e4=pink xe4=red e4=redd e4e4=red e4=red;'),
      NO_MARKS
    );
  });
});
