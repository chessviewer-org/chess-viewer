import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { getCoordinateParams } from 'problemist';

import { drawCoordinates } from '@/lib/chess/coordinateCalculations';

function draw(
  flipped: boolean,
  metrics: Partial<Record<'8' | 'g', Partial<TextMetrics>>> = {}
) {
  const labels: unknown[][] = [];
  const calls: string[] = [];
  const state: Record<string, unknown> = {};
  const ctx = Object.assign(state, {
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    measureText: (sample: '8' | 'g') => metrics[sample] ?? {},
    fillText: (...label: unknown[]) => labels.push(label)
  });
  drawCoordinates(ctx as never, {
    squareSize: 100,
    boardX: 40,
    boardY: 7,
    boardSize: 800,
    rankBandX: 3,
    fileBandY: 900,
    bandSize: 30,
    flipped
  });
  return { labels, calls, state };
}

const measured = {
  '8': { actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 2 },
  g: { actualBoundingBoxAscent: 16, actualBoundingBoxDescent: 6 }
};

describe('printed coordinates', () => {
  test('labels sit in their bands from White and from Black', () => {
    const expected = (ranks: string, files: string) =>
      Array.from({ length: 8 }, (_, i) => [
        [ranks[i], 18, 57 + i * 100 + 9],
        [files[i], 90 + i * 100, 917 + 5]
      ]).flat();
    assert.deepEqual(
      draw(false, measured).labels,
      expected('87654321', 'abcdefgh')
    );
    assert.deepEqual(
      draw(true, measured).labels,
      expected('12345678', 'hgfedcba')
    );
  });

  test('without font metrics the baseline uses the font size', () => {
    const { fontSize } = getCoordinateParams(800);
    const { labels } = draw(false, {
      '8': { actualBoundingBoxAscent: Number.NaN }
    });
    assert.deepEqual(labels[0], ['8', 18, Math.round(57 + fontSize * 0.3)]);
    assert.deepEqual(labels[1], ['a', 90, Math.round(917 + fontSize * 0.3)]);
  });

  test('the drawing state is set once and given back', () => {
    const { calls, state } = draw(false, measured);
    const { fontSize, fontWeight } = getCoordinateParams(800);
    assert.deepEqual(calls, ['save', 'restore']);
    assert.match(
      String(state['font']),
      new RegExp(`^${fontWeight} ${fontSize}px "Inter"`)
    );
    assert.deepEqual(
      [state['fillStyle'], state['textAlign'], state['textBaseline']],
      ['#000000', 'center', 'alphabetic']
    );
  });
});
