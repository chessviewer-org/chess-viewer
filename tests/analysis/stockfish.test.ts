import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';

import {
  buildSearchInput,
  gameEndMessage
} from '@/lib/engines/stockfish/input';
import {
  type LineSteps,
  parseInfo,
  searchLine
} from '@/lib/engines/stockfish/output';
import {
  analysisSettings,
  DEFAULT_ANALYSIS_SETTINGS
} from '@/lib/engines/stockfish/settings';

import {
  created,
  ENDGAME,
  harness,
  KIWIPETE,
  load,
  perft
} from './analysisFixtures';

describe('Stockfish analysis', () => {
  afterEach(() => created.splice(0).forEach((client) => client.destroy()));

  test('move generation matches the published perft counts', () => {
    assert.equal(perft(load(STARTING_FEN), 3), 8902);
    assert.equal(perft(load(KIWIPETE), 2), 2039);
    assert.equal(perft(load(ENDGAME), 3), 2812);
  });

  test('engine lines become numbered SAN with a board per move', () => {
    const fen = `${STARTING_FEN}`;
    const info = parseInfo(
      'info depth 12 seldepth 16 multipv 2 score cp -31 nodes 1 nps 1 time 5 pv g1f3 g8f6 b1c3 e7e5'
    );
    assert.ok(info);
    const line = searchLine(load(fen), 1, info);
    assert.equal(line.id, 2);
    assert.equal(line.score, '-0.3');
    assert.equal(line.key, '1. Nf3 Nf6 2. Nc3 e5');
    assert.deepEqual(
      line.moves.map((move) => move.text),
      ['Nf3', 'Nf6', 'Nc3', 'e5']
    );
    assert.equal(line.moves[0]!.board[5]![5], 'N');
  });

  test('SAN covers castling, disambiguation, promotion and mate', () => {
    const castle = parseInfo('info depth 1 score cp 0 pv e1g1')!;
    assert.match(
      searchLine(load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 1, castle).key,
      /1\. O-O$/
    );
    const rooks = parseInfo('info depth 1 score cp 0 pv a1a3')!;
    assert.match(
      searchLine(load('4k3/8/8/8/8/7R/8/R3K3 w - - 0 1'), 1, rooks).key,
      /Raa3$/
    );
    const promote = parseInfo('info depth 1 score mate 1 pv a7a8q')!;
    const promotion = searchLine(
      load('7k/P7/8/8/8/8/8/K7 w - - 0 1'),
      1,
      promote
    );
    assert.equal(promotion.score, '#1');
    assert.equal(promotion.key, '1. a8=Q+');
    const mate = parseInfo('info depth 1 score mate 1 pv a1a8')!;
    assert.match(
      searchLine(load('7k/6pp/8/8/8/8/8/R3K3 w - - 0 1'), 1, mate).key,
      /Ra8#$/
    );
  });

  test("scores are shown from White's point of view", () => {
    const black = load('4k3/8/8/8/8/8/8/4K3 b - - 0 1');
    const info = parseInfo('info depth 8 score cp 150 pv e8d8')!;
    const line = searchLine(black, 7, info);
    assert.equal(line.score, '-1.5');
    assert.equal(line.key, '7... Kd8');
  });

  test('info lines without a usable score or bound are ignored', () => {
    assert.equal(parseInfo('info depth 3 currmove e2e4'), null);
    assert.equal(
      parseInfo('info depth 3 score cp 10 lowerbound pv e2e4'),
      null
    );
    assert.equal(parseInfo('bestmove e2e4'), null);
  });

  test('positions Stockfish cannot search are rejected before the worker starts', () => {
    assert.throws(() => buildSearchInput('8/8/8/8/8/8/8/8 w - - 0 1'));
    assert.throws(() =>
      buildSearchInput(
        '4k3/8/8/8/8/8/8/3QK3 w - - 0 1'.replace('3QK3', '3QKQ1')
      )
    );
    assert.throws(() => buildSearchInput('wKe1'));
    assert.equal(
      gameEndMessage(buildSearchInput('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')),
      'Stalemate. The game is drawn.'
    );
    assert.match(
      gameEndMessage(buildSearchInput('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1')),
      /^Checkmate\. White wins\./
    );
    assert.equal(gameEndMessage(buildSearchInput(STARTING_FEN)), '');
  });

  test('saved settings are clamped to supported values', () => {
    assert.deepEqual(analysisSettings(null), DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(DEFAULT_ANALYSIS_SETTINGS.lines, 3);
    for (const lines of [1, 2, 3])
      assert.equal(analysisSettings({ lines }).lines, lines);
    for (const lines of [0, 4, 5, 9, 1.5])
      assert.equal(analysisSettings({ lines }).lines, 3);
    assert.equal(analysisSettings({ seconds: 30, lines: 2 }).seconds, 30);
  });

  test('a search reuses computed moves only along an identical move path', () => {
    const start = load(STARTING_FEN);
    const info = (pv: string[]) => ({ multipv: 1, depth: 1, cp: 0, pv });
    const steps: LineSteps = new Map();
    const first = searchLine(start, 1, info(['e2e4', 'e7e5']), steps);
    const deeper = searchLine(start, 1, info(['e2e4', 'e7e5', 'g1f3']), steps);
    const branch = searchLine(start, 1, info(['d2d4', 'e7e5']), steps);

    assert.equal(deeper.moves[0], first.moves[0]);
    assert.equal(deeper.moves[1], first.moves[1]);
    assert.notEqual(branch.moves[1], first.moves[1]);
    assert.notEqual(branch.moves[1]?.fen, first.moves[1]?.fen);
    assert.equal(steps.size, 5);
    for (const [line, pv] of [
      [first, ['e2e4', 'e7e5']],
      [deeper, ['e2e4', 'e7e5', 'g1f3']],
      [branch, ['d2d4', 'e7e5']]
    ] as const)
      assert.deepStrictEqual(line, searchLine(start, 1, info([...pv])));
  });

  test('engine output shows at once, then once per flush, and the last output is never lost', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { client, workers, states } = harness();
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    const worker = workers[0]!;
    worker.say('uciok');
    worker.say('readyok');
    const info = (depth: number, move: string) =>
      `info depth ${depth} multipv 1 score cp ${depth} nodes ${depth} pv ${move}`;
    const running = states.length;
    assert.equal(states.at(-1)?.status, 'running');

    worker.say(info(1, 'e2e4'));
    assert.equal(states.length, running + 1);
    assert.equal(states.at(-1)?.lines[0]?.key, '1. e4');
    assert.equal(states.at(-1)?.depth, 1);

    worker.say(info(2, 'd2d4'));
    worker.say(info(3, 'g1f3'));
    assert.equal(states.length, running + 1);

    t.mock.timers.tick(100);
    assert.equal(states.length, running + 2);
    assert.equal(states.at(-1)?.lines[0]?.key, '1. Nf3');
    assert.equal(states.at(-1)?.depth, 3);

    worker.say(info(4, 'c2c4'));
    worker.say('bestmove c2c4');
    assert.equal(states.length, running + 3);
    assert.equal(states.at(-1)?.status, 'complete');
    assert.equal(states.at(-1)?.lines[0]?.key, '1. c4');
    assert.equal(states.at(-1)?.depth, 4);

    t.mock.timers.tick(1000);
    assert.equal(states.length, running + 3);
  });

  test('one worker serves successive positions and stale output is ignored', () => {
    const { client, workers, states } = harness();
    const settings = { ...DEFAULT_ANALYSIS_SETTINGS, model: '19' as const };
    client.start(STARTING_FEN, settings);
    const worker = workers[0]!;
    assert.deepEqual(worker.sent, [
      'setoption name CanOutputEngineDownloadProgress',
      'uci'
    ]);
    worker.say('uciok');
    assert.ok(worker.sent.includes('isready'));
    worker.say('readyok');
    assert.ok(worker.sent.includes(`position fen ${STARTING_FEN}`));
    worker.say('info depth 5 multipv 1 score cp 20 pv e2e4 e7e5');
    assert.equal(states.at(-1)?.status, 'running');

    const second = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
    client.start(second, settings);
    assert.equal(workers.length, 1);
    assert.equal(worker.sent.at(-2), 'stop');
    assert.equal(worker.sent.at(-1), 'isready');
    worker.say('info depth 9 multipv 1 score cp 99 pv d2d4');
    worker.say('bestmove e2e4');
    assert.notEqual(states.at(-1)?.status, 'complete');
    worker.say('readyok');
    assert.ok(worker.sent.includes(`position fen ${second}`));
    worker.say('info depth 6 multipv 1 score cp 50 pv e2e4');
    worker.say('bestmove e2e4');
    assert.equal(states.at(-1)?.status, 'complete');
    assert.equal(worker.terminated, false);
  });

  test('changing the model starts a fresh worker and destroy terminates it', () => {
    const { client, workers, files } = harness();
    client.start(STARTING_FEN, { ...DEFAULT_ANALYSIS_SETTINGS, model: '19' });
    client.start(STARTING_FEN, { ...DEFAULT_ANALYSIS_SETTINGS, model: '18' });
    assert.equal(workers.length, 2);
    assert.ok(workers[0]!.terminated);
    assert.deepEqual(files, [
      'stockfish-19-lite-single.js',
      'stockfish-18-lite-single.js'
    ]);
    client.destroy();
    assert.ok(workers[1]!.terminated);
  });

  test('finished games never reach the engine', () => {
    const { client, workers, states } = harness();
    client.start('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(workers.length, 0);
    assert.equal(states.at(-1)?.status, 'complete');
    assert.match(states.at(-1)?.message ?? '', /Stalemate/);
  });

  test('illogical positions are rejected with a reason', () => {
    const black = STARTING_FEN.replace(' w ', ' b ');
    assert.throws(() => buildSearchInput(black), /starting position.*White/);
    assert.throws(
      () => buildSearchInput('4k3/8/8/8/8/8/8/3KK3 w - - 0 1'),
      /exactly one king/
    );
    assert.throws(
      () => buildSearchInput('8/8/8/8/8/8/3kK3/8 w - - 0 1'),
      /next to each other/
    );
    assert.throws(
      () => buildSearchInput('4k2R/8/8/8/8/8/8/4K3 w - - 0 1'),
      /in check but it is not their move/
    );
    assert.throws(
      () => buildSearchInput('P3k3/8/8/8/8/8/8/4K3 w - - 0 1'),
      /first or last rank/
    );
    assert.throws(
      () => buildSearchInput('4k3/pppppppp/p7/8/8/8/8/4K3 w - - 0 1'),
      /eight pawns/
    );
    assert.throws(
      () => buildSearchInput('4k3/8/8/8/8/8/PPPPPPPP/QQQQKQQQ w - - 0 1'),
      /promoted/
    );
  });
});

describe('Stockfish client lifecycle', () => {
  afterEach(() => created.splice(0).forEach((client) => client.destroy()));

  const ready = (settings = DEFAULT_ANALYSIS_SETTINGS) => {
    const env = harness();
    env.client.start(STARTING_FEN, settings);
    env.workers[0]!.say('uciok');
    env.workers[0]!.say('readyok');
    return env;
  };

  test('stopping a running search halts the engine and reports it as incomplete', () => {
    const { client, workers, states } = ready();
    client.stop();
    assert.equal(workers[0]!.sent.at(-1), 'stop');
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['stopped', 'Stopped. The search is incomplete.']
    );
    workers[0]!.say('bestmove e2e4');
    assert.equal(states.at(-1)?.status, 'stopped');
  });

  test('a search that outlives its time plus grace is stopped', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const settings = { ...DEFAULT_ANALYSIS_SETTINGS, seconds: 2 };
    const { states } = ready(settings);
    t.mock.timers.tick(6999);
    assert.equal(states.at(-1)?.status, 'running');
    t.mock.timers.tick(1);
    assert.equal(states.at(-1)?.status, 'stopped');
  });

  test('a worker error ends the search and only the current worker counts', () => {
    const { client, workers, states } = harness();
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    const first = workers[0]!;
    let prevented = 0;
    const event = {
      preventDefault: () => {
        prevented += 1;
      }
    } as unknown as ErrorEvent;
    first.onerror!(event);
    assert.equal(prevented, 1);
    assert.equal(first.terminated, true);
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      ['error', 'Stockfish could not run. Reload the engine and try again.']
    );
    const count = states.length;
    first.onerror!(event);
    assert.equal(prevented, 1);
    assert.equal(states.length, count);
  });

  test('an engine that never loads reports a connection error', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { client, workers, states } = harness();
    client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
    t.mock.timers.tick(29_999);
    assert.equal(states.at(-1)?.status, 'loading');
    t.mock.timers.tick(1);
    assert.deepEqual(
      [states.at(-1)?.status, states.at(-1)?.message],
      [
        'error',
        'Stockfish could not load. Check your connection and try again.'
      ]
    );
    assert.equal(workers[0]!.terminated, true);
  });
});
