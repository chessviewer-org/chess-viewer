import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { analysisSettings as popeyeSettings } from '@/lib/engines/popeye/settings';
import {
  analysisSettings,
  DEFAULT_ANALYSIS_SETTINGS,
  HASH_SIZES,
  maxThreads,
  modelById
} from '@/lib/engines/stockfish/settings';
import { UciOptions } from '@/lib/engines/stockfish/uciOptions';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

function device(cores: number, threaded: boolean) {
  stubGlobal('navigator', { hardwareConcurrency: cores, deviceMemory: 8 });
  stubGlobal('crossOriginIsolated', threaded);
}

describe('Stockfish settings', () => {
  afterEach(restoreStubs);

  test('choices and defaults', () => {
    assert.deepEqual(HASH_SIZES, [16, 32, 64, 128, 256]);
    assert.deepEqual(
      [
        DEFAULT_ANALYSIS_SETTINGS.model,
        DEFAULT_ANALYSIS_SETTINGS.seconds,
        DEFAULT_ANALYSIS_SETTINGS.lines
      ],
      ['18', 10, 3]
    );
    assert.equal(modelById('19').id, '19');
  });

  test('threads leave one core free and stop at eight', () => {
    const cases: Array<[number, boolean, number, number]> = [
      [4, true, 4, 3],
      [16, true, 8, 8],
      [9, true, 8, 8],
      [8, true, 8, 7],
      [1, true, 1, 1],
      [16, false, 1, 1]
    ];
    for (const [cores, threaded, most, recommended] of cases) {
      device(cores, threaded);
      assert.deepEqual(
        [maxThreads(), analysisSettings({}).threads],
        [most, recommended],
        `${cores} cores`
      );
    }
  });

  test('a saved thread count is kept inside the limits', () => {
    device(4, true);
    const threads = (value: unknown) =>
      analysisSettings({ threads: value }).threads;
    assert.deepEqual([1, 4, 0, 5, 2.5, '2'].map(threads), [1, 4, 3, 3, 3, 3]);
  });

  test('options are sent once and again after a new engine', () => {
    device(4, true);
    const options = new UciOptions();
    const settings = {
      ...DEFAULT_ANALYSIS_SETTINGS,
      memoryMb: 64,
      threads: 2,
      lines: 3
    };
    const all = [
      'setoption name Hash value 64',
      'setoption name Threads value 2',
      'setoption name MultiPV value 3'
    ];
    assert.deepEqual(options.commands(settings, 20), all);
    assert.deepEqual(options.commands(settings, 20), []);
    assert.deepEqual(options.commands(settings, 1), [
      'setoption name MultiPV value 1'
    ]);
    options.reset();
    assert.deepEqual(options.commands(settings, 3), all);
    device(4, false);
    options.reset();
    assert.deepEqual(options.commands(settings, 3), [all[0], all[2]]);
    device(4, true);
    const least = { ...settings, memoryMb: 1, threads: 1, lines: 1 };
    const fresh = new UciOptions();
    for (let start = 0; start < 2; start++) {
      assert.deepEqual(fresh.commands(least, 20), [
        'setoption name Hash value 1',
        'setoption name Threads value 1',
        'setoption name MultiPV value 1'
      ]);
      fresh.reset();
    }
  });
});

describe('Popeye settings', () => {
  test('saved values are used only when they are offered', () => {
    const defaults = {
      seconds: 30,
      memoryMb: 32,
      solutions: 3,
      variations: true,
      threats: true
    };
    for (const broken of [
      null,
      'text',
      { seconds: 31, memoryMb: 33, solutions: 0, variations: 1, threats: '' },
      { solutions: 6 },
      { solutions: 1_000_000 },
      { solutions: 2.5 },
      { solutions: 'x' }
    ])
      assert.deepEqual(popeyeSettings(broken), defaults);
    for (const solutions of [1, 5]) {
      const saved = {
        seconds: 5,
        memoryMb: 128,
        solutions,
        variations: false,
        threats: false
      };
      assert.deepEqual(popeyeSettings(saved), saved);
    }
  });
});
