import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fairyCode, namedCell } from 'problemist/fairy';

import { memoryStorage, stubGlobal } from '@tests/support/globals';

const KEY = 'fairy-stand-ins';
const values = new Map([
  [
    KEY,
    JSON.stringify({
      NA: 'R90',
      CY: 'P270',
      BI: 'Z1',
      BO: ['Q90'],
      XX: 'Q90',
      toString: 'B90'
    })
  ]
]);
const storage = memoryStorage(values);
let writes = 0;
stubGlobal('localStorage', {
  ...storage,
  getItem: (key: string) => storage.getItem(key),
  setItem: (key: string, value: string) => {
    writes += 1;
    storage.setItem(key, value);
  }
});

const { rememberedStandIns, standInBoard, standInGlyphs } =
  await import('@/lib/pieces/standInGlyphs');

const stored = () => JSON.parse(values.get(KEY)!) as Record<string, string>;

test('only stand-ins of glyphless walks are read back from storage', () => {
  assert.deepEqual(
    [...rememberedStandIns],
    [
      ['NA', 'R90'],
      ['CY', 'P270']
    ]
  );
});

test('a remembered glyph is reused and an unchanged board writes nothing', () => {
  assert.equal(standInGlyphs([namedCell('w', 'NA')]).get('NA'), 'R90');
  assert.equal(writes, 0);
});

test('a newly chosen glyph is stored and survives the next board', () => {
  const glyph = standInGlyphs([namedCell('w', 'BI')]).get('BI')!;
  assert.match(glyph, /^[KQRBNP](?:90|180|270)$/);
  assert.notEqual(glyph, 'R90');
  assert.deepEqual(stored(), { NA: 'R90', CY: 'P270', BI: glyph });
  assert.equal(writes, 1);
  assert.equal(standInGlyphs([namedCell('b', 'BI')]).get('BI'), glyph);
});

test('a glyph taken from another walk is released by that walk', () => {
  const bison = rememberedStandIns.get('BI');
  const board = [namedCell('w', 'NA'), fairyCode('w', 'R', 90)];
  const moved = standInGlyphs(board).get('NA');
  assert.equal(moved, bison);
  assert.deepEqual(stored(), { NA: bison, CY: 'P270' });
});

test('boards draw walks with their remembered glyphs', () => {
  const board = Array.from({ length: 8 }, () => Array<string>(8).fill(''));
  board[0]![0] = namedCell('b', 'CY');
  board[7]![7] = 'K';
  const converted = standInBoard(board);
  assert.equal(converted[0]![0], fairyCode('b', 'P', 270));
  assert.equal(converted[7]![7], 'K');
  assert.equal(converted.flat().filter(Boolean).length, 2);
});
