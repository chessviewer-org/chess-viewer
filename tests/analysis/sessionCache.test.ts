import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN } from '@/lib/chess/fenParser';
import { positionFromFen } from '@/lib/chess/rules/moves';
import { EMPTY_ANALYSIS as EMPTY_POPEYE } from '@/lib/engines/popeye/client';
import { buildAnalysisInput } from '@/lib/engines/popeye/input';
import { solutionLines } from '@/lib/engines/popeye/output';
import { DEFAULT_ANALYSIS_SETTINGS as POPEYE_SETTINGS } from '@/lib/engines/popeye/settings';
import { EMPTY_ANALYSIS as EMPTY_STOCKFISH } from '@/lib/engines/stockfish/client';
import { searchLine } from '@/lib/engines/stockfish/output';
import { EngineSession } from '@/modules/analysis/session/controller';
import { restorePopeye, retainPopeye } from '@/modules/analysis/session/popeye';
import {
  restoreStockfish,
  retainStockfish
} from '@/modules/analysis/session/stockfish';

import { solvePopeye } from '@tests/support/popeye';
import { POPEYE_PROBLEMS } from '@tests/support/popeyeProblems';

import './analysisFixtures';

describe('engine session cache', () => {
  const start = positionFromFen(parseFEN(STARTING_FEN), STARTING_FEN);

  const e4 = searchLine(start, 1, {
    multipv: 1,
    depth: 18,
    cp: 23,
    pv: ['e2e4', 'e7e5', 'g1f3']
  });

  const d4 = searchLine(start, 1, {
    multipv: 2,
    depth: 18,
    cp: 18,
    pv: ['d2d4', 'd7d5']
  });

  const complete = {
    ...EMPTY_STOCKFISH,
    status: 'complete' as const,
    lines: [e4, d4],
    score: '+0.2',
    depth: 18,
    nodes: 18000,
    elapsedMs: 5000
  };

  test('completed positions survive power-off and closing; navigating elsewhere restores the exact original evaluation', () => {
    const session = new EngineSession(EMPTY_STOCKFISH, retainStockfish);
    session.select('start:normal:2pv');
    session.begin();
    session.receive(complete);
    const saved = session.state;
    session.suspend();
    session.select('start:normal:2pv');
    assert.equal(session.complete, true);
    assert.deepEqual(session.state, saved);
    session.select('after-e4:normal:2pv');
    assert.deepEqual(
      session.state.lines,
      [],
      'new positions cannot display the previous position’s PV'
    );
    assert.equal(session.complete, false);
    session.begin();
    session.receive({
      ...EMPTY_STOCKFISH,
      status: 'running',
      lines: [
        searchLine(positionFromFen(e4.moves[0]!.board, e4.moves[0]!.fen!), 1, {
          multipv: 1,
          depth: 10,
          cp: 12,
          pv: ['e7e5']
        })
      ]
    });
    session.select('start:normal:2pv');
    assert.deepEqual(session.state, saved);
    assert.equal(session.state.depth, 18);
    assert.equal(session.state.elapsedMs, 5000);
  });

  test('interrupted searches retain a coherent stronger PV set until a complete fresh rank set arrives', () => {
    const session = new EngineSession(EMPTY_STOCKFISH, retainStockfish);
    session.select('start');
    session.begin();
    session.receive({ ...complete, status: 'running' });
    const stopped = session.suspend();
    assert.equal(stopped.status, 'stopped');
    assert.deepEqual(stopped.lines, [e4, d4]);
    session.begin();
    session.receive({ ...EMPTY_STOCKFISH, status: 'running' });
    assert.deepEqual(session.state.lines, [e4, d4]);
    const nextSecond = searchLine(start, 1, {
      multipv: 2,
      depth: 19,
      cp: -31,
      pv: ['c2c4', 'e7e5']
    });
    session.receive({
      ...EMPTY_STOCKFISH,
      status: 'running',
      lines: [nextSecond],
      depth: 19,
      nodes: 19000
    });
    assert.deepEqual(
      session.state.lines.map((l) => l.id),
      [1, 2]
    );
    assert.equal(session.state.lines[0], e4);
    assert.equal(
      session.state.lines[1],
      d4,
      'an incomplete fresh bundle cannot replace a coherent stored evaluation'
    );
    session.receive({
      ...EMPTY_STOCKFISH,
      status: 'running',
      lines: [e4, nextSecond],
      depth: 19,
      nodes: 19000
    });
    assert.equal(session.state.lines[1], nextSecond);
    session.receive({ ...complete, status: 'running', nodes: 100 });
    assert.equal(
      session.state.lines[1],
      nextSecond,
      'a weaker resumed evaluation cannot overwrite the stronger saved result'
    );
    assert.equal(session.state.nodes, 19000);
    assert.equal(session.state.lines[1].moves[0]!.text, 'c4');
    assert.equal(
      session.state.lines[1].moves[0]!.fen,
      'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq c3 0 1'
    );
  });

  test('late output cannot replace a suspended or newly selected position before its search starts', () => {
    const session = new EngineSession(EMPTY_STOCKFISH, retainStockfish);
    session.select('a');
    session.begin();
    session.receive(complete);
    session.suspend();
    assert.equal(session.receive({ ...complete, score: '-9.9' }), null);
    assert.equal(session.state.score, '+0.2');
    session.select('b');
    assert.equal(session.receive(complete), null);
    assert.equal(session.state.score, '');
    session.select('a');
    assert.equal(session.state.score, '+0.2');
  });

  test('engine settings and threat contexts have independent caches; retry invalidates only the current request', () => {
    const session = new EngineSession(EMPTY_STOCKFISH, retainStockfish);
    session.select('normal:2pv');
    session.begin();
    session.receive(complete);
    session.select('threat:2pv');
    assert.equal(session.state.score, '');
    session.begin();
    session.receive({ ...complete, score: '-1.2' });
    session.select('normal:1pv');
    assert.equal(session.state.lines.length, 0);
    session.select('normal:2pv');
    assert.equal(session.complete, true);
    session.invalidate();
    assert.equal(session.complete, false);
    assert.equal(session.state.lines.length, 0);
    session.select('threat:2pv');
    assert.equal(session.state.score, '-1.2');
  });

  test('errors clear partial output, remain retryable and cannot mark a failed request complete', () => {
    const session = new EngineSession(EMPTY_STOCKFISH, retainStockfish);
    session.select('position');
    session.begin();
    session.receive({ ...complete, status: 'running' });
    const failure = session.fail('Each side needs exactly one king.');
    assert.equal(failure.status, 'error');
    assert.equal(failure.lines.length, 0);
    assert.equal(failure.score, '');
    assert.equal(session.complete, false);
    session.begin();
    assert.equal(session.state.message, '');
    session.receive(complete);
    assert.equal(session.complete, true);
  });

  const problem = POPEYE_PROBLEMS[0];
  const solvePublished = () =>
    solvePopeye(buildAnalysisInput(problem.source, '#2', POPEYE_SETTINGS));

  test('Popeye cache retains real WASM defensive output and exact native move data through suspension and revisiting', async () => {
    const { output, moves } = await solvePublished();
    assert.ok(moves.length > 0);
    const actual = {
      ...EMPTY_POPEYE,
      status: 'running' as const,
      output,
      moves,
      elapsedMs: 125
    };
    const expected = solutionLines(actual.output, actual.moves);
    assert.equal(expected[0]!.key, problem.firstSolution);
    assert.ok(expected[0]!.variations.length > 0);
    const session = new EngineSession(EMPTY_POPEYE, retainPopeye);
    session.select('native:published-mach-chinese');
    session.begin();
    session.receive(actual);
    session.suspend();
    session.begin();
    session.receive({ ...EMPTY_POPEYE, status: 'loading' });
    assert.equal(session.state.output, actual.output);
    assert.deepEqual(session.state.moves, actual.moves);
    session.receive({ ...actual, status: 'complete' });
    session.select('different-native-context');
    assert.equal(session.state.output, '');
    session.select('native:published-mach-chinese');
    assert.equal(session.complete, true);
    assert.deepEqual(
      solutionLines(session.state.output, session.state.moves),
      expected
    );
    assert.deepEqual(
      session.state.moves.map((move) => move.intent),
      actual.moves.map((move) => move.intent)
    );
  });

  test('saved Popeye and Stockfish evaluations survive a reload only when intact', async () => {
    const { output, moves } = await solvePublished();
    const popeye = {
      ...EMPTY_POPEYE,
      status: 'complete' as const,
      output,
      moves,
      elapsedMs: 900
    };
    const reloaded = restorePopeye(structuredClone(popeye));
    assert.deepEqual(reloaded, popeye);
    assert.equal(
      solutionLines(reloaded.output, reloaded.moves)[0]!.key,
      problem.firstSolution
    );
    assert.deepEqual(restoreStockfish(structuredClone(complete)), complete);
    for (const corrupt of [
      { ...popeye, status: 'running' },
      { ...popeye, moves: [{ ...popeye.moves[0], board: [[]] }] },
      { ...popeye, output: 42 },
      null
    ])
      assert.equal(restorePopeye(structuredClone(corrupt)), null);
    assert.equal(
      restoreStockfish({ ...complete, lines: [{ ...e4, moves: [{}] }] }),
      null
    );

    const session = new EngineSession(EMPTY_POPEYE, retainPopeye);
    session.select('fresh');
    session.begin();
    session.receive({ ...popeye, status: 'running', output: 'live' });
    session.hydrate(
      new Map([
        ['fresh', popeye],
        ['saved', popeye]
      ])
    );
    assert.equal(session.state.output, 'live');
    session.select('saved');
    assert.equal(session.complete, true);
    assert.deepEqual(session.state, popeye);
  });
});
