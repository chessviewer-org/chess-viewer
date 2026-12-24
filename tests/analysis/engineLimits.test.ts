import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { readDevice, recommendedHash } from '@/lib/engines/core/device';
import {
  MEMORY_SIZES,
  SEARCH_DEBOUNCE_MS,
  SEARCH_TIMES
} from '@/lib/engines/core/limits';
import {
  isSolutionLine,
  isText,
  restoredBase
} from '@/lib/engines/core/restore';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

describe('choices offered to the user', () => {
  test('search times, memory sizes and intervals', () => {
    assert.deepEqual(SEARCH_TIMES, [5, 10, 30, 60, 120, 300, 600]);
    assert.deepEqual(MEMORY_SIZES, [16, 32, 64, 128]);
    assert.equal(SEARCH_DEBOUNCE_MS, 120);
    assert.equal(ADVANCED_FEN_CONFIG.MAX_FENS, 10);
    assert.equal(ADVANCED_FEN_CONFIG.DEFAULT_INTERVAL, 3);
    assert.deepEqual(
      ADVANCED_FEN_CONFIG.INTERVAL_OPTIONS.map(({ value, label }) => [
        value,
        label
      ]),
      [1, 2, 3, 5, 10].map((value) => [value, `${value}s`])
    );
  });
});

describe('engine memory for a device', () => {
  afterEach(restoreStubs);

  test('reads the browser and falls back to a small machine', () => {
    stubGlobal('navigator', { hardwareConcurrency: 12, deviceMemory: 8 });
    assert.deepEqual(readDevice(), { cores: 12, memoryGb: 8 });
    stubGlobal('navigator', { hardwareConcurrency: 0 });
    assert.deepEqual(readDevice(), { cores: 1, memoryGb: 4 });
    stubGlobal('navigator', undefined);
    assert.deepEqual(readDevice(), { cores: 2, memoryGb: 4 });
  });

  test('takes 16 MB per core but at most a sixteenth of the memory', () => {
    const hash = (cores: number, memoryGb: number) =>
      recommendedHash(MEMORY_SIZES, cores, memoryGb);
    assert.deepEqual(
      [hash(1, 8), hash(2, 8), hash(3, 8), hash(8, 8), hash(64, 1)],
      [16, 32, 32, 128, 64]
    );
    assert.equal(hash(1, 0.1), 16);
    assert.equal(recommendedHash([16, 17], 1, 8), 16);
    assert.equal(recommendedHash([64, 64.05], 64, 1), 64);
  });
});

describe('saved engine results', () => {
  const board = () => Array.from({ length: 8 }, () => Array(8).fill(''));
  const base = { status: 'complete', message: '', elapsedMs: 5 };
  const move = (extra: object = {}) => ({
    text: 'e4',
    board: board(),
    ...extra
  });
  const line = (extra: object = {}) => ({
    id: 1,
    key: 'k',
    moves: [move()],
    variations: [{ id: 2, text: 'v', moves: [move()] }],
    ...extra
  });

  test('engine output is kept up to 8 MB', () => {
    const longest = 'x'.repeat(8 * 1024 * 1024);
    assert.equal(isText(longest), true);
    assert.equal(isText(`${longest}x`), false);
  });

  test('only a finished state with bounded text is read', () => {
    for (const status of ['complete', 'stopped', 'timeout'])
      assert.deepEqual(restoredBase({ ...base, status }), { ...base, status });
    for (const broken of [
      null,
      [],
      'text',
      { ...base, status: 'running' },
      { ...base, status: 3 },
      { ...base, message: 'x'.repeat(4097) },
      { ...base, message: 1 },
      { ...base, elapsedMs: Number.NaN },
      { ...base, elapsedMs: '5' }
    ])
      assert.equal(restoredBase(broken), null);
    const longest = { ...base, message: 'x'.repeat(4096) };
    assert.deepEqual(restoredBase(longest), longest);
  });

  test('a line is accepted at its limits and refused just past them', () => {
    const motion = { id: 1, piece: 'K', removed: false, path: [-1, 0, 63] };
    const animation = { before: board(), motions: [motion] };
    const intent = { from: 0, to: 63, capture: -1, via: -1, exchange: false };
    const accepted = [
      line(),
      line({ score: 'x'.repeat(64), key: 'x'.repeat(512) }),
      line({ moves: [move({ text: 'x'.repeat(512), fen: 'x'.repeat(4096) })] }),
      line({ moves: [move({ animation, intent, before: board() })] })
    ];
    for (const entry of accepted) assert.equal(isSolutionLine(entry), true);

    const badMove = (extra: object) => line({ moves: [move(extra)] });
    const badMotion = (extra: object) =>
      badMove({
        animation: { ...animation, motions: [{ ...motion, ...extra }] }
      });
    const badIntent = (extra: object) =>
      badMove({ intent: { ...intent, ...extra } });
    const refused = [
      null,
      line({ id: 1.5 }),
      line({ key: 'x'.repeat(513) }),
      line({ score: 'x'.repeat(65) }),
      line({ score: 1 }),
      line({ moves: {} }),
      line({ variations: {} }),
      line({ variations: [null] }),
      line({ variations: [{ id: 'a', text: 'v', moves: [] }] }),
      line({ variations: [{ id: 2, text: 'x'.repeat(4097), moves: [] }] }),
      line({ variations: [{ id: 2, text: 'v', moves: {} }] }),
      line({ variations: [{ id: 2, text: 'v', moves: [null] }] }),
      badMove({ text: 'x'.repeat(513) }),
      badMove({ fen: 'x'.repeat(4097) }),
      badMove({ board: board().slice(1) }),
      badMove({ board: 'x'.repeat(8) }),
      badMove({ board: [...board().slice(1), Array(7).fill('')] }),
      badMove({ board: [...board().slice(1), 'xxxxxxxx'] }),
      badMove({ board: [...board().slice(1), Array(8).fill('x'.repeat(65))] }),
      badMove({ before: [] }),
      badMove({ animation: null }),
      badMove({ animation: { ...animation, before: [] } }),
      badMove({ animation: { ...animation, motions: {} } }),
      badMove({ animation: { ...animation, motions: [null] } }),
      badMotion({ id: 'a' }),
      badMotion({ piece: 'x'.repeat(65) }),
      badMotion({ removed: 0 }),
      badMotion({ path: 5 }),
      badMotion({ path: [64] }),
      badMotion({ path: [-2] }),
      badMotion({ path: [0.5] }),
      badMove({ intent: null }),
      ...['from', 'to', 'capture', 'via'].map((key) =>
        badIntent({ [key]: 64 })
      ),
      badIntent({ exchange: 'no' })
    ];
    for (const [index, entry] of refused.entries())
      assert.equal(isSolutionLine(entry), false, `case ${index}`);
  });
});
