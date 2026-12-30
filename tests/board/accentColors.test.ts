import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from 'problemist';

import { hintColor, threatColor } from '@/lib/color/accent';

const BOARDS = [
  ['#f5c400', '#e53935', '#53a3f2', '#55120b'],
  ['#e53935', '#7a1f1d', '#f5c400', '#f7a597'],
  ['#ffffff', '#f5c400', '#1b71bc', '#e53935'],
  ['#ffd54f', '#c62828', '#53a3f2', '#e8777a'],
  ['#eeeed2', '#769656', '#1b71bc', '#c13140'],
  ['#000000', '#ffffff', '#17843f', '#e53935'],
  ['#808080', '#808080', '#f5c400', '#f7a597'],
  ['#ff8a65', '#d84315', '#4afbf2', '#551018'],
  ['#90caf9', '#1565c0', '#b39f18', '#fa676e'],
  ['#a5d6a7', '#2e7d32', '#53a3f2', '#fa676e'],
  ['#ce93d8', '#6a1b9a', '#3c812b', '#c13425'],
  ['#ffff00', '#ff0000', '#53a3f2', '#f7a597'],
  ['#fff59d', '#fbc02d', '#1b71bc', '#e53935'],
  ['#bcaaa4', '#4e342e', '#1b71bc', '#c13425'],
  ['#ff0000', '#00ff00', '#53a3f2', '#551018']
] as const;

for (const [light, dark, hint, threat] of BOARDS)
  test(`arrow colours on ${light} and ${dark} stay as designed`, () => {
    assert.deepEqual(
      [hintColor(light, dark), threatColor(light, dark)],
      [hint, threat]
    );
  });

test('unreadable square colours give the default arrows', () => {
  assert.deepEqual([hintColor('nope'), threatColor()], ['#f5c400', '#e53935']);
});

test('the ready-made arrows of the default board are the calculated ones', () => {
  const board = [DEFAULT_LIGHT_SQUARE, DEFAULT_DARK_SQUARE];
  const calculated = board.map((colour) => colour.toUpperCase());
  assert.notDeepEqual(calculated, board);
  assert.equal(hintColor(...board), hintColor(...calculated));
  assert.equal(threatColor(...board), threatColor(...calculated));
});
