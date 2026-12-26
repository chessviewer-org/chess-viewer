import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';

import {
  editorExportFen,
  type ExportPageConfig,
  parseExportPageConfig
} from '@/modules/export/exportConfig';

const VALID: ExportPageConfig = {
  fen: '8/8/8/8/8/8/8/8 w - - 0 1',
  pieceStyle: 'cburnett',
  showCoords: true,
  showThinFrame: false,
  lightSquare: '#f0d9b5',
  darkSquare: '#b58863',
  flipped: false,
  marks: {
    shapes: [{ from: [6, 4], to: [4, 4], brush: 'green' }],
    highlights: [{ square: [0, 7], brush: 'yellow' }]
  },
  showMarks: true
};

const without = (key: keyof ExportPageConfig) => {
  const { [key]: _omitted, ...rest } = VALID;
  return JSON.stringify(rest);
};

describe('parseExportPageConfig', () => {
  test('returns the config when every field is valid', () => {
    assert.deepEqual(parseExportPageConfig(JSON.stringify(VALID)), VALID);
  });

  test('returns null when nothing is stored', () => {
    assert.equal(parseExportPageConfig(null), null);
  });

  test('returns null for malformed JSON', () => {
    assert.equal(parseExportPageConfig('{"fen":'), null);
  });

  test('returns null for non-object JSON', () => {
    assert.equal(parseExportPageConfig('[]'), null);
    assert.equal(parseExportPageConfig('"board"'), null);
    assert.equal(parseExportPageConfig('null'), null);
  });

  test('returns null for the partial config that used to crash the page', () => {
    const partial = JSON.stringify({
      fen: VALID.fen,
      showCoords: true,
      showThinFrame: true
    });
    assert.equal(parseExportPageConfig(partial), null);
  });

  for (const key of Object.keys(VALID) as (keyof ExportPageConfig)[])
    test(`returns null when ${key} is missing`, () => {
      assert.equal(parseExportPageConfig(without(key)), null);
    });

  test('returns null when a string field has the wrong type', () => {
    assert.equal(
      parseExportPageConfig(JSON.stringify({ ...VALID, fen: 5 })),
      null
    );
  });

  test('returns null when a mark is not on the board', () => {
    const marks = {
      shapes: [],
      highlights: [{ square: [8, 0], brush: 'red' }]
    };
    assert.equal(
      parseExportPageConfig(JSON.stringify({ ...VALID, marks })),
      null
    );
  });

  test('returns null when a boolean field has the wrong type', () => {
    assert.equal(
      parseExportPageConfig(JSON.stringify({ ...VALID, flipped: 'false' })),
      null
    );
  });
});

describe('editorExportFen', () => {
  test('keeps the position the editor stored', () => {
    const fen = '4k3/8/8/8/4P3/8/8/4K3 w - - 0 1';
    assert.equal(editorExportFen(fen), fen);
  });

  test('falls back to the starting position for an invalid stored FEN', () => {
    assert.equal(
      editorExportFen('rnbqkbnr/pppppppp/9/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1'),
      STARTING_FEN
    );
    assert.equal(editorExportFen(''), STARTING_FEN);
  });
});
