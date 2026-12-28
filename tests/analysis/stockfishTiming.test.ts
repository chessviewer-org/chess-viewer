import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';

import { StockfishClient } from '@/lib/engines/stockfish/client';
import { DEFAULT_ANALYSIS_SETTINGS } from '@/lib/engines/stockfish/settings';

import { nextTask } from '@tests/support/globals';

import { created, harness } from './analysisFixtures';

const LINE = 'info depth 2 multipv 1 score cp 10 pv e2e4';

function loading() {
  const engine = harness();
  engine.client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
  const worker = engine.workers[0]!;
  const last = () => engine.states.at(-1)!;
  const download = async (percent: number) => {
    worker.progressPort!.postMessage({ percent });
    for (let turn = 0; turn < 10; turn++) await nextTask();
    return last().download;
  };
  return { ...engine, worker, last, download };
}

describe('Stockfish loading and timing', () => {
  afterEach(() => created.splice(0).forEach((client) => client.destroy()));

  test('time counts from the start of the search', (t) => {
    let now = 500;
    t.mock.method(performance, 'now', () => now);
    const { client, worker, last } = loading();
    assert.equal(last().elapsedMs, 0);
    worker.say('uciok');
    worker.say('readyok');
    now = 800;
    worker.say(LINE);
    assert.equal(last().elapsedMs, 300);
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    assert.deepEqual([last().status, last().elapsedMs], ['loading', 0]);
  });

  test('the download is shown in steps of one percent and at its end', async (t) => {
    let now = 0;
    t.mock.method(performance, 'now', () => now);
    const { states, download } = loading();
    now = 400;
    assert.equal(await download(0.5), 0.5);
    const shown = states.length;
    assert.equal(await download(0.505), 0.5);
    assert.equal(states.length, shown);
    assert.equal(await download(0.75), 0.75);
    assert.equal(await download(0.995), 0.995);
    assert.equal(await download(1), 1);
  });

  test('an engine read from the cache shows no download', async (t) => {
    let now = 100;
    t.mock.method(performance, 'now', () => now);
    const { states, download } = loading();
    const shown = states.length;
    now = 499;
    assert.equal(await download(0.6), 0);
    assert.equal(await download(1), 0);
    assert.equal(states.length, shown);
    now = 500;
    assert.equal(await download(0.7), 0.7);
  });

  test('a moving download keeps the engine from being given up', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { download, last } = loading();
    t.mock.timers.tick(29_000);
    await download(0.5);
    t.mock.timers.tick(29_999);
    assert.equal(last().status, 'loading');
    t.mock.timers.tick(1);
    assert.equal(last().status, 'error');
  });

  test('nothing is shown after the engine is gone', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { client, worker, states } = loading();
    const port = worker.progressPort!;
    worker.say('uciok');
    worker.say('readyok');
    worker.say(LINE);
    worker.say(LINE);
    client.destroy();
    const shown = states.length;
    port.postMessage({ percent: 1 });
    for (let turn = 0; turn < 10; turn++) await nextTask();
    t.mock.timers.tick(60_000);
    assert.equal(states.length, shown);
  });

  test('a new engine gets its options again', () => {
    const { client, workers } = harness();
    const start = (model: '18' | '19') => {
      client.start(STARTING_FEN, { ...DEFAULT_ANALYSIS_SETTINGS, model });
      const worker = workers.at(-1)!;
      worker.say('uciok');
      worker.say('readyok');
      return worker.sent.filter((command) =>
        /^setoption .* value/.test(command)
      );
    };
    const first = start('18');
    assert.equal(first.length, 2);
    assert.deepEqual(start('19'), first);
  });

  test('stopping keeps the last line that was not shown yet', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { client, worker, last, states } = loading();
    worker.say('uciok');
    worker.say('readyok');
    worker.say(LINE);
    worker.say(LINE.replace('depth 2', 'depth 7'));
    client.stop();
    assert.deepEqual([last().status, last().depth], ['stopped', 7]);
    const shown = states.length;
    t.mock.timers.tick(60_000);
    assert.equal(states.length, shown);
  });

  test('a hypothetical position is searched only when asked for', () => {
    const { client, states } = harness();
    const checked = STARTING_FEN.replace(' w ', ' b ');
    assert.throws(() => client.start(checked, DEFAULT_ANALYSIS_SETTINGS));
    client.start(checked, DEFAULT_ANALYSIS_SETTINGS, true);
    assert.equal(states.at(-1)?.status, 'loading');
  });

  test('a browser that cannot start the engine says so', () => {
    const states: string[] = [];
    const client = new StockfishClient(
      ({ status, message }) => states.push(`${status}: ${message}`),
      () => {
        throw new Error('blocked');
      }
    );
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(
      states.at(-1),
      'error: Your browser could not start the analysis worker.'
    );
  });

  test('the first percent of a download is already shown', async (t) => {
    let now = 0;
    t.mock.method(performance, 'now', () => now);
    const { download } = loading();
    now = 1000;
    assert.equal(await download(0.009), 0);
    assert.equal(await download(0.01), 0.01);
  });

  test('a restart waits for the answer to its own settings', () => {
    const { client, worker, last } = loading();
    worker.say('uciok');
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    worker.say('readyok');
    assert.equal(last().status, 'loading');
    worker.say('readyok');
    assert.equal(last().status, 'running');
  });

  test('a finished search stays finished and ignores other output', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { worker, last, states } = loading();
    worker.say('uciok');
    worker.say('readyok');
    worker.say('info string NNUE evaluation enabled');
    worker.say(LINE);
    worker.say(LINE);
    worker.say('bestmove e2e4');
    assert.equal(last().status, 'complete');
    const shown = states.length;
    t.mock.timers.tick(600_000);
    assert.deepEqual([last().status, states.length], ['complete', shown]);
  });

  test('lines are shown together and a new state shows them only once', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { worker, states, client } = loading();
    worker.say('uciok');
    worker.say('readyok');
    worker.say(LINE);
    const shown = states.length;
    worker.say(LINE);
    worker.say(LINE);
    t.mock.timers.tick(99);
    assert.equal(states.length, shown);
    t.mock.timers.tick(1);
    assert.equal(states.length, shown + 1);
    worker.say(LINE);
    client.stop();
    t.mock.timers.tick(1000);
    assert.equal(states.length, shown + 2);
  });
});
