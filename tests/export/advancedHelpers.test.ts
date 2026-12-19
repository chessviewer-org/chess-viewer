import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  buildFenConfig,
  resolveFileName,
  uniqueName,
  withDefaults
} from '@/views/advancedFen/utils/advancedExportHelpers';
import {
  applyToAll,
  clampBoardSize,
  settingsFrom,
  toPreset,
  validateBoardSize
} from '@/views/advancedFen/utils/boardSettings';
import { parseSmartNaming } from '@/views/advancedFen/utils/parseSmartNaming';

import { SIZE_ERROR } from '@tests/support/pageFixtures';

describe('smart naming', () => {
  test('returns blank names for blank input and none for a zero count', () => {
    assert.deepEqual(parseSmartNaming('', 3), ['', '', '']);
    assert.deepEqual(parseSmartNaming('   ', 2), ['', '']);
    assert.deepEqual(parseSmartNaming('Game', 0), []);
  });

  test('numbers every position when there is no range token', () => {
    assert.deepEqual(parseSmartNaming(' Game ', 3), [
      'Game-1',
      'Game-2',
      'Game-3'
    ]);
    assert.deepEqual(parseSmartNaming('A, B', 2), ['A, B-1', 'A, B-2']);
  });

  test('numbers a range from one and numbers the uncovered slots by position', () => {
    assert.deepEqual(parseSmartNaming('Mate[2-3]', 4), [
      'Mate-1',
      'Mate-1',
      'Mate-2',
      'Mate-4'
    ]);
  });

  test('accepts reversed ranges and ranges that start at zero', () => {
    assert.deepEqual(parseSmartNaming('A[3-1]', 3), ['A-1', 'A-2', 'A-3']);
    assert.deepEqual(parseSmartNaming('A[0-2]', 2), ['A-1', 'A-2']);
  });

  test('clips a range at the position count', () => {
    assert.deepEqual(parseSmartNaming('A[2-9]', 3), ['A-1', 'A-1', 'A-2']);
    assert.deepEqual(parseSmartNaming('A[1-99999999999]', 2), ['A-1', 'A-2']);
  });

  test('later ranges overwrite earlier ones and the last base fills the gaps', () => {
    assert.deepEqual(parseSmartNaming('A[1-2], B[2-3]', 5), [
      'A-1',
      'B-1',
      'B-2',
      'B-4',
      'B-5'
    ]);
  });

  test('ignores tokens that are not ranges once a range exists', () => {
    assert.deepEqual(parseSmartNaming('loose, A[1-1], A[2', 2), ['A-1', 'A-2']);
  });

  test('treats a range without a base name as a plain name', () => {
    assert.deepEqual(parseSmartNaming(' [1-2]', 2), ['[1-2]-1', '[1-2]-2']);
  });
});

describe('advanced export helpers', () => {
  const chained = {
    fen: 'chained-fen',
    pieceStyle: 'merida',
    boardSize: 5,
    showCoords: false,
    showCoordinateBorder: false,
    showThinFrame: true,
    lightSquare: '#111111',
    darkSquare: '#222222',
    flipped: true,
    pieceImages: {},
    exportQuality: 3
  };

  test('uniqueName suffixes collisions case-insensitively and records the pick', () => {
    const used = new Set<string>();
    assert.equal(uniqueName('Mate', used), 'Mate');
    assert.equal(uniqueName('mate', used), 'mate-2');
    assert.equal(uniqueName('MATE', used), 'MATE-3');
    assert.deepEqual([...used], ['mate', 'mate-2', 'mate-3']);
  });

  test('uniqueName skips a suffix that is already taken by another name', () => {
    const used = new Set(['a', 'a-2']);
    assert.equal(uniqueName('a', used), 'a-3');
    assert.deepEqual([...used], ['a', 'a-2', 'a-3']);
  });

  test('resolveFileName prefers the saved name of an unchained position', () => {
    assert.equal(resolveFileName('Study', false, ['x-1'], 0), 'Study-1');
    assert.equal(resolveFileName('Study[1-1]', false, ['x-1'], 0), 'Study-1');
  });

  test('resolveFileName uses the parsed names when chained or unsaved', () => {
    assert.equal(resolveFileName('Study', true, ['p-1', 'p-2'], 1), 'p-2');
    assert.equal(resolveFileName(undefined, false, ['p-1', 'p-2'], 1), 'p-2');
    assert.equal(resolveFileName('', false, ['p-1', 'p-2'], 0), 'p-1');
  });

  test('resolveFileName strips forbidden characters and falls back by position', () => {
    assert.equal(resolveFileName('a/b', false, [], 0), 'ab-1');
    assert.equal(resolveFileName(undefined, false, [], 4), 'Position-5');
    assert.equal(resolveFileName(undefined, true, ['', 'x'], 0), 'Position-1');
    assert.equal(resolveFileName('CON[1-1]', false, [], 2), 'CON-1');
  });

  test('withDefaults resolves saved, then initial, then built-in values', () => {
    assert.deepEqual(withDefaults({}, {}), {
      pieceStyle: 'cburnett',
      boardSize: 8,
      exportQuality: 2,
      showCoords: true,
      showCoordinateBorder: true,
      showThinFrame: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      isFlipped: false
    });
    assert.deepEqual(
      withDefaults(
        { boardSize: 0, showCoords: false, isFlipped: true },
        {
          boardSize: 6,
          showCoords: true,
          exportQuality: 4,
          lightSquare: '#fff'
        }
      ),
      {
        pieceStyle: 'cburnett',
        boardSize: 0,
        exportQuality: 4,
        showCoords: false,
        showCoordinateBorder: true,
        showThinFrame: false,
        lightSquare: '#fff',
        darkSquare: '#b58863',
        isFlipped: true
      }
    );
  });

  test('buildFenConfig reuses the chained config but swaps in the position', () => {
    assert.deepEqual(buildFenConfig('f', { boardSize: 4 }, {}, chained, true), {
      ...chained,
      fen: 'f'
    });
  });

  test('buildFenConfig builds an unchained config from the saved settings', () => {
    assert.deepEqual(
      buildFenConfig(
        'f',
        { boardSize: 4, isFlipped: true, lightSquare: '#abc' },
        { pieceStyle: 'merida' },
        chained,
        false
      ),
      {
        pieceStyle: 'merida',
        boardSize: 4,
        exportQuality: 2,
        showCoords: true,
        showCoordinateBorder: true,
        showThinFrame: false,
        lightSquare: '#abc',
        darkSquare: '#b58863',
        fen: 'f',
        flipped: true,
        pieceImages: {}
      }
    );
  });
});

describe('board settings helpers', () => {
  test('toPreset only recognises the three preset sizes', () => {
    assert.deepEqual([4, 6, 8, 5, 0, 8.5].map(toPreset), [
      4,
      6,
      8,
      'custom',
      'custom',
      'custom'
    ]);
  });

  test('clampBoardSize holds sizes inside four to eight', () => {
    assert.deepEqual(
      [-1, 3.99, 4, 6.5, 8, 8.01, 1e9].map(clampBoardSize),
      [4, 4, 4, 6.5, 8, 8, 8]
    );
  });

  test('applyToAll merges the snapshot over each position without mutating', () => {
    const settings = {
      a: { boardSize: 5, fileName: 'keep' },
      z: { boardSize: 7 }
    };
    const next = applyToAll(settings, ['a', 'b'], {
      boardSize: 6,
      showThinFrame: true
    });
    assert.deepEqual(next, {
      a: { boardSize: 6, fileName: 'keep', showThinFrame: true },
      b: { boardSize: 6, showThinFrame: true },
      z: { boardSize: 7 }
    });
    assert.deepEqual(settings, {
      a: { boardSize: 5, fileName: 'keep' },
      z: { boardSize: 7 }
    });
    assert.deepEqual(applyToAll(settings, [], { boardSize: 1 }), settings);
  });

  test('validateBoardSize reports non-numbers and out-of-range sizes', () => {
    assert.equal(validateBoardSize(''), null);
    assert.equal(validateBoardSize('   '), null);
    assert.equal(
      validateBoardSize('abc'),
      'Board size must be a valid number.'
    );
    assert.equal(
      validateBoardSize('Infinity'),
      'Board size must be a valid number.'
    );
    assert.equal(validateBoardSize('3.99'), SIZE_ERROR);
    assert.equal(validateBoardSize('8.01'), SIZE_ERROR);
    assert.equal(validateBoardSize('4'), null);
    assert.equal(validateBoardSize(' 8 '), null);
  });

  test('settingsFrom applies built-in defaults and the fallback formats', () => {
    assert.deepEqual(settingsFrom({}, {}, ['jpeg', 'png']), {
      pieceStyle: 'cburnett',
      boardSize: 8,
      boardSizePreset: 8,
      customBoardSizeInput: '8',
      exportQuality: 2,
      showCoords: true,
      showCoordinateBorder: true,
      showThinFrame: false,
      isFlipped: false,
      showCoordinates: true,
      selectedFormats: ['jpeg', 'png'],
      fileNamesInput: ''
    });
  });

  test('settingsFrom lets saved values beat the initial props', () => {
    assert.deepEqual(
      settingsFrom(
        {
          boardSize: 5,
          selectedFormats: ['svg'],
          fileName: '',
          showCoordinates: false,
          isFlipped: true
        },
        { fileName: 'initial', pieceStyle: 'merida' },
        ['png']
      ),
      {
        pieceStyle: 'merida',
        boardSize: 5,
        boardSizePreset: 'custom',
        customBoardSizeInput: '5',
        exportQuality: 2,
        showCoords: true,
        showCoordinateBorder: true,
        showThinFrame: false,
        isFlipped: true,
        showCoordinates: false,
        selectedFormats: ['svg'],
        fileNamesInput: ''
      }
    );
  });

  test('settingsFrom falls back when the saved formats are empty or the name is unset', () => {
    const result = settingsFrom(
      { selectedFormats: [] },
      { fileName: 'initial' },
      ['png']
    );
    assert.deepEqual(result.selectedFormats, ['png']);
    assert.equal(result.fileNamesInput, 'initial');
  });
});
