import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import {
  moveAt,
  moveTokens,
  solutionSequence
} from '@/components/interactions/Analysis/preview/lines';
import { EngineSession } from '@/components/interactions/Analysis/session/controller';
import {
  clearEvaluations,
  evaluationBytes,
  EvaluationStore
} from '@/components/interactions/Analysis/session/evaluationStore';
import {
  popeyeReport,
  restorePopeye,
  retainPopeye
} from '@/components/interactions/Analysis/session/popeye';
import {
  restoreStockfish,
  retainStockfish
} from '@/components/interactions/Analysis/session/stockfish';
import { analysisBoardMove } from '@/components/interactions/Analysis/tree/editorMoves';
import type { AnalysisTree } from '@/components/interactions/Analysis/tree/model';
import {
  mainlineEndNode,
  nextLineNode,
  variationStartNode
} from '@/components/interactions/Analysis/tree/navigation';
import {
  describePieceMove,
  describePiecePlacement
} from '@/components/interactions/Analysis/tree/notes';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree,
  editAnalysisTree,
  lastAnalysisNode,
  nextAnalysisNode,
  playAnalysisLine,
  selectAnalysisNode,
  syncAnalysisPosition
} from '@/components/interactions/Analysis/tree/operations';
import { analysisPgn } from '@/components/interactions/Analysis/tree/pgn';
import {
  draftAnchor,
  historyRows
} from '@/components/interactions/Analysis/tree/presentation';
import { restoreAnalysisTree } from '@/components/interactions/Analysis/tree/storage';
import {
  moveBoardCell,
  setBoardCell
} from '@/components/interactions/Board/boardUpdates';
import { directMoveAnimation } from '@/engines/animation';
import { lineArrows, moveArrow } from '@/engines/core/arrows';
import { recommendedHash } from '@/engines/core/device';
import { type PreviewMove, type SolutionLine } from '@/engines/core/types';
import { EMPTY_ANALYSIS as EMPTY_POPEYE } from '@/engines/popeye/client';
import { buildAnalysisInput } from '@/engines/popeye/input';
import { type PopeyeMove, solutionLines } from '@/engines/popeye/output';
import { DEFAULT_ANALYSIS_SETTINGS as POPEYE_SETTINGS } from '@/engines/popeye/settings';
import { orthodoxMoveAnimation } from '@/engines/rules/animation';
import {
  legalMoves,
  parseUciMove,
  play,
  type Position,
  positionFromFen
} from '@/engines/rules/moves';
import {
  boardMove,
  flipTurn,
  moveDestinations
} from '@/engines/rules/position';
import {
  type AnalysisState,
  EMPTY_ANALYSIS as EMPTY_STOCKFISH,
  StockfishClient
} from '@/engines/stockfish/client';
import { buildSearchInput, gameEndMessage } from '@/engines/stockfish/input';
import {
  type LineSteps,
  parseInfo,
  searchLine
} from '@/engines/stockfish/output';
import {
  analysisSettings,
  DEFAULT_ANALYSIS_SETTINGS
} from '@/engines/stockfish/settings';
import { hintColor, threatColor } from '@/shared/utils/color/accent';
import {
  contrastRatio,
  hueChroma,
  parseColor,
  toLab
} from '@/shared/utils/color/space';
import { namedCell } from '@/shared/utils/fairyCells';
import { parseFEN, positionContext } from '@/shared/utils/fenParser';
import { stateFingerprint } from '@/shared/utils/stateFingerprint';

import { memoryStorage, restoreStubs, stubGlobal } from './support/globals';
import { solvePopeye } from './support/popeye';
import { POPEYE_PROBLEMS } from './support/popeyeProblems';

describe('Stockfish analysis', () => {
  const KIWIPETE =
    'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

  const ENDGAME = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1';

  const load = (fen: string): Position => positionFromFen(parseFEN(fen), fen);

  const perft = (position: Position, depth: number): number =>
    depth === 0
      ? 1
      : legalMoves(position).reduce(
          (total, move) => total + perft(play(position, move), depth - 1),
          0
        );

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

  class FakeWorker {
    sent: string[] = [];
    progressPort: MessagePort | null = null;
    terminated = false;
    onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
    onerror: ((event: ErrorEvent) => void) | null = null;
    postMessage(command: string | { progressPort: MessagePort }) {
      if (typeof command !== 'string') {
        this.progressPort = command.progressPort;
        return;
      }
      this.sent.push(command);
    }
    terminate() {
      this.terminated = true;
    }
    say(text: string) {
      this.onmessage?.({ data: text } as MessageEvent<unknown>);
    }
  }

  const created: StockfishClient[] = [];

  afterEach(() => created.splice(0).forEach((client) => client.destroy()));

  function harness(onUpdate?: (state: AnalysisState) => void) {
    const workers: FakeWorker[] = [];
    const files: string[] = [];
    const states: AnalysisState[] = [];
    const client = new StockfishClient(
      (state) => {
        states.push(state);
        onUpdate?.(state);
      },
      (file) => {
        const worker = new FakeWorker();
        workers.push(worker);
        files.push(file);
        return worker as unknown as Worker;
      }
    );
    created.push(client);
    return { client, workers, files, states };
  }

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

  test('stale castling and en passant fields are dropped before the search', () => {
    const search = buildSearchInput('4k3/8/8/8/8/8/8/R3K3 w KQkq e3 3 9');
    assert.equal(search.fen, '4k3/8/8/8/8/8/8/R3K3 w Q - 3 9');
  });

  test('board moves follow the rules and update the position fields', () => {
    const board = parseFEN(STARTING_FEN);
    const ok = boardMove(STARTING_FEN, board, [6, 4], [4, 4]);
    assert.ok(ok && ok !== 'free');
    assert.equal(ok.fenMetadata, 'b KQkq e3 0 1');
    assert.equal(boardMove(STARTING_FEN, board, [6, 4], [3, 4]), null);
    assert.equal(boardMove(STARTING_FEN, board, [1, 4], [3, 4]), null);
    const castleFen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    const moved = boardMove(castleFen, parseFEN(castleFen), [7, 4], [7, 6]);
    assert.ok(moved && moved !== 'free');
    assert.equal(moved.board[7]![5], 'R');
    assert.equal(moved.fenMetadata, 'b kq - 1 1');
  });

  test('standard move animations follow legal castling, en passant and promotion effects', () => {
    const animation = (fen: string, uci: string) => {
      const position = load(fen);
      const move = parseUciMove(position, uci);
      assert.ok(move, `${uci} is legal`);
      return {
        animation: orthodoxMoveAnimation(position, move),
        after: play(position, move)
      };
    };

    const castle = animation('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1');
    assert.deepEqual(
      castle.animation.motions.map(({ piece, path }) => [piece, ...path]),
      [
        ['K', 60, 62],
        ['R', 63, 61]
      ]
    );
    assert.equal(castle.after.board[7]![5], 'R');

    const ep = animation('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6');
    assert.deepEqual(
      ep.animation.motions.map(({ piece, path, removed }) => [
        piece,
        ...path,
        removed
      ]),
      [
        ['p', 27, true],
        ['P', 28, 19, false]
      ]
    );
    assert.equal(ep.after.board[3]![3], '');

    const promotion = animation('7k/P7/8/8/8/8/8/K7 w - - 0 1', 'a7a8q');
    assert.deepEqual(
      promotion.animation.motions.map(({ piece, path }) => [piece, ...path]),
      [['P', 8, 0]]
    );
    assert.equal(promotion.after.board[0]![0], 'Q');

    const free = directMoveAnimation(parseFEN(STARTING_FEN), [6, 4], [4, 4]);
    assert.deepEqual(free?.motions[0]?.path, [52, 36]);
  });

  test('move targets mark captures and respect pins', () => {
    const fen = '4k3/8/8/8/1b6/8/3N4/4K3 w - - 0 1';
    const targets = moveDestinations(parseFEN(fen), fen, 6, 3);
    assert.deepEqual(targets, []);
    const free = '4k3/8/8/2p5/8/3N4/8/4K3 w - - 0 1';
    const reachable = moveDestinations(parseFEN(free), free, 5, 3);
    assert.equal(reachable.length, 7);
    assert.ok(
      reachable.some(({ to, capture }) => to[0] === 3 && to[1] === 2 && capture)
    );
  });

  test('fairy pieces use their own move tables and conditions switch hints off', () => {
    const doc = [
      'BeginProblem',
      'Stipulation #2',
      'Pieces White Ka1 AMd4',
      'Pieces Black Kh8',
      'EndProblem'
    ].join('\n');
    const board = parseFEN(doc);
    const amazon = board[4]![3]!;
    assert.match(amazon, /@AM/);
    const targets = moveDestinations(board, doc, 4, 3);
    assert.ok(targets.length > 20);
    const conditioned = doc.replace(
      'Stipulation #2',
      'Stipulation #2\nCondition Circe'
    );
    assert.deepEqual(
      moveDestinations(parseFEN(conditioned), conditioned, 4, 3),
      []
    );
    assert.equal(
      boardMove(conditioned, parseFEN(conditioned), [4, 3], [0, 3]),
      'free'
    );
  });

  test('every engine move carries the full position that playing it produces', () => {
    const info = parseInfo('info depth 4 score cp 0 pv e2e4 e7e5')!;
    const line = searchLine(load(STARTING_FEN), 1, info);
    assert.equal(
      line.moves[0]!.fen,
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
    assert.equal(
      line.moves[1]!.fen,
      'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2'
    );
    assert.deepEqual(line.moves[0]!.animation?.before, parseFEN(STARTING_FEN));
    assert.deepEqual(line.moves[0]!.animation?.motions[0]?.path, [52, 36]);
  });

  test('isolated pages use the threaded build and send the thread count', () => {
    const scope = globalThis as { crossOriginIsolated?: boolean };
    scope.crossOriginIsolated = true;
    try {
      const { client, workers, files } = harness();
      client.start(STARTING_FEN, {
        ...DEFAULT_ANALYSIS_SETTINGS,
        model: '19',
        threads: 3
      });
      assert.deepEqual(files, ['stockfish-19-lite.js']);
      workers[0]!.say('uciok');
      assert.ok(workers[0]!.sent.includes('setoption name Threads value 3'));
    } finally {
      delete scope.crossOriginIsolated;
    }
  });

  test('arrows follow the piece that moved, including castling, en passant and promotion', () => {
    const arrowOf = (fen: string, uci: string) => {
      const board = parseFEN(fen);
      const position = load(fen);
      const move = parseUciMove(position, uci)!;
      return moveArrow(board, play(position, move).board);
    };
    const squares = (arrow: ReturnType<typeof moveArrow>) =>
      arrow && [arrow.from.join(), arrow.to.join()];
    assert.deepEqual(squares(arrowOf(STARTING_FEN, 'g1f3')), ['7,6', '5,5']);
    assert.deepEqual(
      squares(arrowOf('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1')),
      ['7,4', '7,6']
    );
    assert.deepEqual(
      squares(arrowOf('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6')),
      ['3,4', '2,3']
    );
    assert.deepEqual(
      squares(arrowOf('7k/P7/8/8/8/8/8/K7 w - - 0 1', 'a7a8q')),
      ['1,0', '0,0']
    );
    const first = parseFEN(STARTING_FEN);
    const after = play(
      load(STARTING_FEN),
      parseUciMove(load(STARTING_FEN), 'e2e4')!
    );
    assert.equal(
      lineArrows(first, [after.board, after.board, undefined]).length,
      1
    );
  });

  const ratio = (a: string, b: string) =>
    contrastRatio(parseColor(a)!, parseColor(b)!);

  const hueOf = (color: string) => hueChroma(toLab(parseColor(color)!)).hue;

  test('accent colours stay yellow and red when visible and otherwise adapt to the board', () => {
    assert.equal(hintColor('#1c1c1c', '#3a3a3a'), '#f5c400');
    assert.equal(threatColor('#f0d9b5'), '#e53935');
    for (const [light, dark] of [
      ['#f0d9b5', '#b58863'],
      ['#eeeed2', '#769656'],
      ['#dee3e6', '#8ca2ad'],
      ['#f5c400', '#fff2a8']
    ] as const) {
      const hint = hintColor(light!, dark!);
      for (const square of [light!, dark!])
        assert.ok(ratio(hint, square) >= 1.4, `${hint} on ${square}`);
      const hue = hueOf(hint);
      assert.ok(hue < 280 || hue > 335, `hint ${hint} is purple on ${light}`);
    }
  });

  test('threat colours stay in the red family and away from a green board', () => {
    const green = threatColor('#eeeed2', '#769656');
    const hue = hueOf(green);
    assert.ok(hue < 70 || hue > 340, `threat ${green} is not warm`);
    assert.ok(ratio(green, '#769656') >= 1.4);
  });

  test('threat mode hands the move to the opponent', () => {
    assert.equal(
      flipTurn(STARTING_FEN),
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1'
    );
    assert.equal(
      flipTurn('4k3/8/8/8/8/8/4P3/4K3 b - e3 5 9'),
      '4k3/8/8/8/8/8/4P3/4K3 w - - 5 9'
    );
  });

  test('hash follows the device: cores and a sixteenth of memory', () => {
    const sizes = [16, 32, 64, 128, 256];
    assert.equal(recommendedHash(sizes, 5, 8), 64);
    assert.equal(recommendedHash(sizes, 2, 1), 32);
    assert.equal(recommendedHash(sizes, 16, 16), 256);
    assert.equal(recommendedHash(sizes, 8, 1), 64);
    assert.equal(recommendedHash(sizes, 1, 0.25), 16);
  });

  test(
    'engine download progress reaches the state while loading',
    { timeout: 5000 },
    async () => {
      let resolveProgress: (state: AnalysisState) => void = () => {};
      const progress = new Promise<AnalysisState>((resolve) => {
        resolveProgress = resolve;
      });
      const { client, workers } = harness((state) => {
        if (state.download > 0) resolveProgress(state);
      });
      client.start(STARTING_FEN, DEFAULT_ANALYSIS_SETTINGS);
      const port = workers[0]!.progressPort!;
      port.postMessage({ percent: 0.4 });
      const state = await progress;
      assert.equal(state.status, 'loading');
      assert.equal(state.download, 0.4);
      port.close();
    }
  );
});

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
    assert.equal(session.state.lines[1]!.moves[0]!.text, 'c4');
    assert.equal(
      session.state.lines[1]!.moves[0]!.fen,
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
      solutionLines(reloaded!.output, reloaded!.moves)[0]!.key,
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

describe('analysis tree', () => {
  const initial = () => ({
    board: parseFEN(STARTING_FEN),
    metadata: positionContext(STARTING_FEN)
  });

  test('free illegal moves record the exact squares and restore the entire previous position', () => {
    const start = initial();
    const tree = createAnalysisTree(start);
    const moved = moveBoardCell(start.board, 7, 0, 3, 4);
    const note = describePieceMove(start.board, [7, 0], [3, 4]);
    const next = appendAnalysisPosition(tree, { ...start, board: moved }, note);
    assert.equal(note.kind, 'edit');
    assert.match(note.text, /White rook a1–e5/);
    assert.match(note.description, /does not advance the turn/);
    assert.equal(tree.nodes[0]!.children.length, 0);
    assert.equal(next.nodes[next.current]!.position.board[3]![4], 'R');
    const restored = selectAnalysisNode(next, 0);
    assert.equal(
      analysisNodeFen(restored.nodes[restored.current]!),
      STARTING_FEN
    );
    assert.equal(nextAnalysisNode(restored), next.current);
  });

  test('forking from an earlier node preserves both continuations and redo follows the selected branch', () => {
    const start = initial();
    let tree = createAnalysisTree(start);
    const a = { ...start, board: moveBoardCell(start.board, 6, 4, 4, 4) };
    tree = appendAnalysisPosition(tree, a);
    const first = tree.current;
    tree = selectAnalysisNode(tree, 0);
    const b = { ...start, board: moveBoardCell(start.board, 6, 3, 4, 3) };
    tree = appendAnalysisPosition(tree, b);
    const second = tree.current;
    assert.deepEqual(tree.nodes[0]!.children, [first, second]);
    tree = selectAnalysisNode(tree, first);
    tree = selectAnalysisNode(tree, 0);
    assert.equal(nextAnalysisNode(tree), first);
    tree = selectAnalysisNode(tree, second);
    tree = selectAnalysisNode(tree, 0);
    assert.equal(lastAnalysisNode(tree), second);
  });

  test('identical continuations are reused without erasing alternatives or adding duplicate moves', () => {
    const start = initial();
    const moved = { ...start, board: moveBoardCell(start.board, 6, 4, 4, 4) };
    let tree = createAnalysisTree(start);
    assert.equal(appendAnalysisPosition(tree, initial()), tree);
    tree = appendAnalysisPosition(tree, moved);
    const id = tree.current;
    tree = selectAnalysisNode(tree, 0);
    tree = appendAnalysisPosition(tree, moved);
    assert.equal(tree.current, id);
    assert.equal(Object.keys(tree.nodes).length, 2);
    assert.equal(selectAnalysisNode(tree, 999), tree);
  });

  test('PV click plays only the requested prefix and never creates unplayed future moves', () => {
    const start = initial();
    const line = searchLine(positionFromFen(start.board, STARTING_FEN), 1, {
      multipv: 1,
      depth: 10,
      cp: 20,
      pv: ['e2e4', 'e7e5', 'g1f3']
    });
    const tree = playAnalysisLine(createAnalysisTree(start), line.moves, 0);
    assert.equal(Object.keys(tree.nodes).length, 2);
    assert.equal(tree.nodes[tree.current]!.note.text, 'e4');
    const end = tree.nodes[lastAnalysisNode(tree)]!;
    assert.equal(
      analysisNodeFen(end),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
    assert.equal(nextAnalysisNode(tree), undefined);
    const extended = playAnalysisLine(
      selectAnalysisNode(tree, 0),
      line.moves,
      1
    );
    assert.equal(Object.keys(extended.nodes).length, 3);
    assert.equal(extended.nodes[extended.current]!.note.text, 'e5');
    assert.equal(nextAnalysisNode(extended), undefined);
    assert.equal(tree.nodes[tree.current]!.note.kind, 'move');
  });

  test('placements, removals and same-color replacements identify every affected piece', () => {
    const board = initial().board;
    const capture = describePieceMove(board, [7, 0], [6, 0]);
    assert.match(capture.description, /Replaced white pawn on a2/);
    const placement = describePiecePlacement(board, 7, 0, 'nQ270');
    assert.match(placement.description, /neutral queen \(270°\)/);
    assert.match(placement.description, /Replaced white rook/);
    assert.match(
      describePiecePlacement(board, 7, 0, '').description,
      /Removed white rook from a1/
    );
  });

  test('metadata-only changes and named fairy artwork survive navigation without being converted to orthodox pieces', () => {
    const start = initial();
    const fairy = namedCell('n', 'G');
    const position = {
      ...start,
      board: setBoardCell(start.board, 4, 4, fairy),
      metadata: { ...start.metadata, fenMetadata: 'b - - 3 7' }
    };
    let tree = appendAnalysisPosition(createAnalysisTree(start), position);
    const node = tree.current;
    tree = selectAnalysisNode(tree, 0);
    tree = selectAnalysisNode(tree, node);
    assert.equal(tree.nodes[node]!.position.board[4]![4], fairy);
    assert.equal(tree.nodes[node]!.position.metadata.fenMetadata, 'b - - 3 7');
    const altered = appendAnalysisPosition(tree, {
      ...position,
      metadata: { fenMetadata: 'w - - 3 7' }
    });
    assert.equal(
      altered.nodes[altered.current]!.note.text,
      'Position settings'
    );
  });

  test('nested solver variations recover their actual shared ancestors from native before/after boards', () => {
    const start = initial().board;
    const afterKey = moveBoardCell(start, 6, 4, 4, 4);
    const afterDefense = moveBoardCell(afterKey, 1, 2, 3, 2);
    const afterReply = moveBoardCell(afterDefense, 7, 6, 5, 5);
    const key: PreviewMove = {
      text: 'key',
      board: afterKey,
      animation: { before: start, motions: [] }
    };
    const defense: PreviewMove = {
      text: 'defense',
      board: afterDefense,
      animation: { before: afterKey, motions: [] }
    };
    const reply: PreviewMove = {
      text: 'reply',
      board: afterReply,
      animation: { before: afterDefense, motions: [] }
    };
    const solution: SolutionLine = {
      id: 1,
      key: 'key',
      moves: [key],
      variations: [
        { id: 2, text: 'defense', moves: [defense] },
        { id: 3, text: 'reply', moves: [reply] }
      ]
    };
    assert.deepEqual(
      solutionSequence(solution, solution.variations[1]!.moves),
      [key, defense, reply]
    );
  });

  test('fairy navigation restores native move context together with the problem conditions', () => {
    const source =
      'BeginProblem\nStipulation #2\nCondition Circe\nPieces White Kh1 Ra2\nPieces Black Kh8 Sb2\nEndProblem';
    const position = {
      board: parseFEN(source),
      metadata: positionContext(source)
    };
    const board = setBoardCell(
      moveBoardCell(position.board, 6, 0, 6, 1),
      0,
      1,
      'n'
    );
    const move: PopeyeMove = {
      text: 'Ra2*b2[+bSb8]',
      board,
      intent: { from: 48, to: 49, capture: 49, via: -1, exchange: false }
    };
    let tree = playAnalysisLine(createAnalysisTree(position), [move], 0);
    const id = tree.current;
    tree = selectAnalysisNode(tree, 0);
    tree = selectAnalysisNode(tree, id);
    const restored = tree.nodes[tree.current]!;
    assert.deepEqual((restored.note.move as PopeyeMove).intent, move.intent);
    assert.match(analysisNodeFen(restored), /condition Circe/i);
    assert.match(analysisNodeFen(restored), /stipulation #2/i);
    assert.equal(restored.position.board[0]![1], 'n');
    assert.equal(restored.position.board[6]![1], 'R');
  });

  // These are user workflows with independently specified positions and notation,
  // not expected values produced by the functions under test.
  const snapshot = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });

  const playEditor = (
    tree: ReturnType<typeof createAnalysisTree>,
    from: [number, number],
    to: [number, number]
  ) => {
    const move = analysisBoardMove(
      tree.nodes[tree.current]!.position,
      from,
      to
    );
    assert.ok(move, 'a real board move must produce a position');
    return appendAnalysisPosition(tree, move.position, move.note);
  };

  test('rules-off workflow distinguishes legal play, backwards pawn edits and consecutive same-color moves without consuming turns', () => {
    let tree = createAnalysisTree(initial());
    tree = playEditor(tree, [6, 3], [4, 3]); // d4
    assert.equal(tree.nodes[tree.current]!.note.text, 'd4');
    assert.equal(
      analysisNodeFen(tree.nodes[tree.current]!),
      'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1'
    );
    tree = playEditor(tree, [1, 3], [3, 3]); // ...d5
    tree = playEditor(tree, [4, 3], [5, 3]); // white pawn backwards: annotation
    assert.equal(tree.nodes[tree.current]!.note.kind, 'edit');
    assert.match(
      tree.nodes[tree.current]!.note.description,
      /White pawn moved from d4 to d3/
    );
    assert.equal(
      tree.nodes[tree.current]!.position.metadata.fenMetadata,
      'w KQkq d6 0 2'
    );
    tree = playEditor(tree, [7, 1], [5, 2]); // Nc3: still white's turn
    assert.equal(tree.nodes[tree.current]!.note.text, 'Nc3');
    tree = playEditor(tree, [6, 4], [4, 4]); // white again: edit, although e4 has valid geometry
    assert.equal(tree.nodes[tree.current]!.note.kind, 'edit');
    assert.match(
      tree.nodes[tree.current]!.note.description,
      /White pawn moved from e2 to e4/
    );
    assert.equal(
      tree.nodes[tree.current]!.position.metadata.fenMetadata.split(' ')[0],
      'b'
    );
    tree = playEditor(tree, [1, 4], [3, 4]); // ...e5
    assert.equal(tree.nodes[tree.current]!.note.text, 'e5');
    tree = playEditor(tree, [0, 1], [3, 2]); // illegal knight b8-c5
    assert.equal(tree.nodes[tree.current]!.note.kind, 'edit');
    assert.match(
      tree.nodes[tree.current]!.note.description,
      /Black knight moved from b8 to c5/
    );
    assert.equal(
      tree.nodes[tree.current]!.position.metadata.fenMetadata,
      'w KQkq e6 0 3'
    );
    assert.equal(
      analysisNodeFen(tree.nodes[tree.current]!),
      'r1bqkbnr/ppp2ppp/8/2npp3/4P3/2NP4/PPP2PPP/R1BQKBNR w KQkq e6 0 3'
    );
  });

  test('rules-off legal special moves update all affected squares, rights and SAN', () => {
    for (const [before, from, to, san, after] of [
      [
        'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
        [7, 4],
        [7, 6],
        'O-O',
        'r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1'
      ],
      [
        '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2',
        [3, 4],
        [2, 3],
        'exd6',
        '4k3/8/3P4/8/8/8/8/4K3 b - - 0 2'
      ],
      [
        '7k/P7/8/8/8/8/8/7K w - - 0 1',
        [1, 0],
        [0, 0],
        'a8=Q+',
        'Q6k/8/8/8/8/8/8/7K b - - 0 1'
      ]
    ] as const) {
      const result = analysisBoardMove(snapshot(before), [...from], [...to]);
      assert.ok(result);
      assert.equal(result.note.kind, 'move');
      assert.equal(result.note.text, san);
      const tree = appendAnalysisPosition(
        createAnalysisTree(snapshot(before)),
        result.position,
        result.note
      );
      assert.equal(analysisNodeFen(tree.nodes[tree.current]!), after);
      assert.ok(result.preview.animation?.motions.length);
    }
    // Moving a pinned rook sideways is geometrically possible, but exposes its king.
    const pinned = analysisBoardMove(
      snapshot('4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1'),
      [6, 4],
      [6, 5]
    );
    assert.equal(pinned?.note.kind, 'edit');
    assert.equal(pinned?.position.metadata.fenMetadata, 'w - - 0 1');
  });

  function branchedGame() {
    let tree = playEditor(createAnalysisTree(initial()), [6, 4], [4, 4]); // 1 e4
    const e4 = tree.current;
    tree = playEditor(tree, [1, 4], [3, 4]); // e5
    const e5 = tree.current;
    tree = playEditor(tree, [7, 6], [5, 5]); // Nf3
    const nf3 = tree.current;
    tree = playEditor(selectAnalysisNode(tree, e4), [1, 2], [3, 2]); // c5
    const c5 = tree.current;
    tree = playEditor(tree, [7, 1], [5, 2]); // Nc3
    return { tree, e4, e5, nf3, c5, nc3: tree.current };
  }

  function assertNavigable(tree: ReturnType<typeof createAnalysisTree>) {
    const seen = new Set<number>();
    const visit = (id: number) => {
      assert.ok(
        !seen.has(id),
        'tree must not contain cycles or duplicate parents'
      );
      seen.add(id);
      const node = tree.nodes[id]!;
      for (const child of node.children) {
        assert.equal(tree.nodes[child]!.parent, id);
        visit(child);
      }
      if (tree.preferred[id] !== undefined)
        assert.ok(node.children.includes(tree.preferred[id]!));
    };
    visit(0);
    assert.equal(
      seen.size,
      Object.keys(tree.nodes).length,
      'no orphan positions may survive'
    );
    assert.ok(
      seen.has(tree.current),
      'selected position must remain navigable'
    );
  }

  test('deleting a move removes its descendants, preserves sibling variation and repairs navigation', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const changed = editAnalysisTree(selectAnalysisNode(tree, nf3), {
      type: 'delete',
      id: e5
    });
    assert.equal(changed.current, e4);
    assert.equal(changed.nodes[e5], undefined);
    assert.equal(changed.nodes[nf3], undefined);
    assert.deepEqual(changed.nodes[e4]!.children, [c5]);
    assert.equal(lastAnalysisNode(changed), nc3);
    assert.equal(
      analysisNodeFen(changed.nodes[nc3]!),
      'rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2'
    );
    assert.ok(
      tree.nodes[nf3],
      'the original snapshot remains available for restore'
    );
    assertNavigable(changed);
  });

  test('delete-after keeps the selected move and sibling lines; delete-before makes its exact position the new root', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const trimmed = editAnalysisTree(selectAnalysisNode(tree, nf3), {
      type: 'deleteAfter',
      id: e5
    });
    assert.equal(trimmed.current, e5);
    assert.equal(trimmed.nodes[nf3], undefined);
    assert.ok(trimmed.nodes[c5]);
    assert.ok(trimmed.nodes[nc3]);
    assertNavigable(trimmed);
    const before = editAnalysisTree(tree, { type: 'deleteBefore', id: e4 });
    assert.equal(
      analysisNodeFen(before.nodes[0]!),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
    assert.deepEqual(before.nodes[0]!.children, [e5, c5]);
    assert.equal(before.nodes[e4], undefined);
    assert.equal(before.current, nc3);
    assertNavigable(before);
    const selectedRoot = editAnalysisTree(selectAnalysisNode(tree, e4), {
      type: 'deleteBefore',
      id: e4
    });
    assert.equal(selectedRoot.current, 0);
    assertNavigable(selectedRoot);
  });

  test('annotations and promoting a variation preserve positions, continuations and engine move payloads', () => {
    const { tree, e4, e5, c5, nc3 } = branchedGame();
    const originalFen = analysisNodeFen(tree.nodes[c5]!);
    for (const annotation of ['!', '?', '!!', '??', '!?', '?!'] as const) {
      const changed = editAnalysisTree(tree, {
        type: 'annotate',
        id: c5,
        annotation
      });
      assert.equal(changed.nodes[c5]!.annotation, annotation);
      assert.equal(analysisNodeFen(changed.nodes[c5]!), originalFen);
      assert.equal(changed.nodes[c5]!.note.move, tree.nodes[c5]!.note.move);
      assert.deepEqual(changed.nodes[c5]!.children, [nc3]);
      assert.equal(tree.nodes[c5]!.annotation, undefined);
      assert.equal(
        editAnalysisTree(changed, { type: 'annotate', id: c5 }).nodes[c5]!
          .annotation,
        undefined
      );
    }
    const promoted = editAnalysisTree(tree, { type: 'promote', id: c5 });
    assert.deepEqual(promoted.nodes[e4]!.children, [c5, e5]);
    assert.equal(analysisNodeFen(promoted.nodes[c5]!), originalFen);
    assertNavigable(promoted);
    assert.equal(editAnalysisTree(tree, { type: 'delete', id: 0 }), tree);
    assert.equal(editAnalysisTree(tree, { type: 'delete', id: 999 }), tree);
    assert.equal(
      editAnalysisTree(tree, { type: 'annotate', id: 0, annotation: '?' }),
      tree
    );
  });

  test('notation pairs white and black moves on numbered rows, with illegal edits between the actual turns', () => {
    let tree = createAnalysisTree(initial());
    for (const [from, to] of [
      [
        [6, 3],
        [4, 3]
      ],
      [
        [1, 3],
        [3, 3]
      ],
      [
        [7, 1],
        [5, 2]
      ],
      [
        [0, 1],
        [2, 2]
      ]
    ] as [[number, number], [number, number]][])
      tree = playEditor(tree, from, to);
    const compact = (game: typeof tree) =>
      historyRows(game, game.nodes[0]!.children[0]!).map((row) =>
        row.kind === 'moves'
          ? {
              number: row.number,
              white: row.white?.note.text,
              black: row.black?.note.text
            }
          : row.kind
      );
    assert.deepEqual(compact(tree), [
      { number: 1, white: 'd4', black: 'd5' },
      { number: 2, white: 'Nc3', black: 'Nc6' }
    ]);
    tree = createAnalysisTree(initial());
    for (const [from, to] of [
      [
        [6, 3],
        [4, 3]
      ],
      [
        [1, 3],
        [3, 3]
      ],
      [
        [4, 3],
        [5, 3]
      ],
      [
        [7, 1],
        [5, 2]
      ],
      [
        [6, 4],
        [4, 4]
      ],
      [
        [1, 4],
        [3, 4]
      ]
    ] as [[number, number], [number, number]][])
      tree = playEditor(tree, from, to);
    assert.deepEqual(compact(tree), [
      { number: 1, white: 'd4', black: 'd5' },
      'edit',
      { number: 2, white: 'Nc3', black: undefined },
      'edit',
      { number: 2, white: undefined, black: 'e5' }
    ]);
  });

  test('notation interrupts after the main move for alternatives and then continues the main line, as Lila does', () => {
    const { tree, c5 } = branchedGame();
    const rows = historyRows(tree, tree.nodes[0]!.children[0]!);
    const moveRow = (index: number) => {
      const row = rows[index]!;
      assert.equal(row.kind, 'moves');
      return row as Extract<typeof row, { kind: 'moves' }>;
    };
    assert.equal(moveRow(0).black!.note.text, 'e5');
    assert.deepEqual(rows[1], { kind: 'branch', start: c5 });
    assert.equal(moveRow(2).white!.note.text, 'Nf3');
    const setup = appendAnalysisPosition(
      createAnalysisTree(snapshot('8/8/8/8/8/8/8/8 w - - 0 1')),
      initial()
    );
    assert.deepEqual(historyRows(setup, setup.current), []);
  });

  test('analysis next/end follow the main line while nested promotion makes the full selected path main', () => {
    const { tree, e4, e5, nf3, c5, nc3 } = branchedGame();
    const atFork = selectAnalysisNode(tree, e4);
    assert.equal(
      nextLineNode(atFork),
      e5,
      'last visited side line must not replace the main continuation'
    );
    assert.equal(
      mainlineEndNode(selectAnalysisNode(tree, nc3)),
      nf3,
      'End returns to the end of the main line from a side line'
    );
    let nested = playEditor(selectAnalysisNode(tree, c5), [6, 3], [4, 3]);
    const d4 = nested.current;
    nested = editAnalysisTree(nested, { type: 'promote', id: d4 });
    assert.equal(nested.nodes[e4]!.children[0], c5);
    assert.equal(nested.nodes[c5]!.children[0], d4);
    assert.equal(mainlineEndNode(nested), d4);
    assert.ok(nested.nodes[nc3]);
    assert.ok(nested.nodes[nf3]);
    assertNavigable(nested);
  });

  test('a hydrated URL position becomes the real root before play, while later position edits preserve the played tree', () => {
    const linked = snapshot('7k/5K2/6Q1/8/8/8/8/8 w - - 0 1');
    const initialized = syncAnalysisPosition(
      createAnalysisTree(initial()),
      linked
    );
    assert.equal(initialized.current, 0);
    assert.equal(initialized.nextId, 1);
    assert.equal(
      analysisNodeFen(initialized.nodes[0]!),
      '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1'
    );
    assert.deepEqual(initialized.nodes[0]!.children, []);
    let played = playEditor(createAnalysisTree(initial()), [6, 4], [4, 4]);
    const e4 = played.current;
    played = syncAnalysisPosition(played, linked);
    assert.equal(played.nodes[played.current]!.parent, e4);
    assert.equal(played.nodes[e4]!.note.text, 'e4');
    const verified = syncAnalysisPosition(
      createAnalysisTree(initial()),
      linked,
      {
        kind: 'move',
        text: 'native',
        description: 'Verified native move'
      }
    );
    assert.equal(
      verified.nodes[verified.current]!.parent,
      0,
      'verified moves cannot replace the starting position'
    );
  });
});

describe('analysis storage', () => {
  const position = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });

  const continued = () =>
    appendAnalysisPosition(
      createAnalysisTree(position(STARTING_FEN)),
      position('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1')
    );

  test('serialized history restores the start selection without forgetting its continuation', () => {
    const tree = selectAnalysisNode(continued(), 0);
    const restored = restoreAnalysisTree(JSON.parse(JSON.stringify(tree)));
    assert.deepEqual(restored, tree);
    assert.equal(
      analysisNodeFen(restored!.nodes[restored!.nodes[0]!.children[0]!]!),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
  });

  test('serialized history restores the last selection and annotations', () => {
    const tree = continued();
    tree.nodes[1]!.annotation = '!';
    assert.deepEqual(
      restoreAnalysisTree(JSON.parse(JSON.stringify(tree))),
      tree
    );
  });

  test('incomplete, cyclic and invalid board snapshots are rejected', () => {
    for (const corrupt of [
      null,
      {},
      { ...continued(), current: 99 },
      { ...continued(), nextId: 1 }
    ])
      assert.equal(restoreAnalysisTree(corrupt), null);
    const dangling = continued();
    dangling.nodes[1]!.parent = 99;
    assert.equal(restoreAnalysisTree(dangling), null);
    const cycle = continued();
    cycle.nodes[1]!.children.push(0);
    assert.equal(restoreAnalysisTree(cycle), null);
    const invalid = continued();
    invalid.nodes[1]!.position.board.pop();
    assert.equal(restoreAnalysisTree(invalid), null);
  });
});

describe('solution move previews', () => {
  const position = positionFromFen(parseFEN(STARTING_FEN), STARTING_FEN);

  const line = (multipv: number, cp: number, pv: string[]) =>
    searchLine(position, 1, { multipv, cp, pv, depth: 10 });

  test('a preview follows its line and ply when the engine replaces and reorders results', () => {
    const location = { solutionId: 2, moveIndex: 1 };
    const first = line(2, 30, ['e2e4', 'e7e5']);
    const next = line(2, -125, ['d2d4', 'g8f6']);
    const other = line(1, 50, ['c2c4', 'e7e5']);
    assert.equal(moveAt([first, other], location), first.moves[1]);
    assert.equal(moveAt([other, next], location), next.moves[1]);
    assert.equal(moveAt([other, next], location)?.text, 'Nf6');
    assert.notDeepEqual(first.moves[1]?.board, next.moves[1]?.board);
  });

  test('move tokens keep a key only while everything before them is unchanged', () => {
    const tokens = (text: string, sans: string[]) =>
      moveTokens(
        text,
        sans.map((san) => ({ text: san }) as PreviewMove)
      );
    const first = tokens('1. e4 e5 2. Nf3 Nc6', ['e4', 'e5', 'Nf3', 'Nc6']);
    const sameStart = tokens('1. e4 e5 2. Bc4 Bc5', ['e4', 'e5', 'Bc4', 'Bc5']);
    const changedStart = tokens('1. d4 e5 2. Nf3 Nc6', [
      'd4',
      'e5',
      'Nf3',
      'Nc6'
    ]);
    const keys = (parts: ReturnType<typeof tokens>) => parts.map((p) => p.key);

    assert.deepStrictEqual(
      first.map((p) => [p.text, p.moveIndex]),
      [
        ['1. ', undefined],
        ['e4', 0],
        [' ', undefined],
        ['e5', 1],
        [' 2. ', undefined],
        ['Nf3', 2],
        [' ', undefined],
        ['Nc6', 3]
      ]
    );
    assert.equal(
      new Set(keys(first)).size,
      first.length,
      'keys must be unique'
    );
    assert.deepStrictEqual(
      keys(sameStart).slice(0, 5),
      keys(first).slice(0, 5)
    );
    assert.deepStrictEqual(
      keys(sameStart)
        .slice(5)
        .filter((key) => keys(first).includes(key)),
      []
    );
    assert.deepStrictEqual(keys(changedStart)[0], keys(first)[0]);
    assert.deepStrictEqual(
      keys(changedStart)
        .slice(1)
        .filter((key) => keys(first).includes(key)),
      []
    );
    assert.equal(
      tokens('1. e4 e5 +0.3', ['e4', 'e5']).at(-1)?.key,
      'tail:1. e4 e5 +0.3'
    );
    assert.equal(first.map((p) => p.text).join(''), '1. e4 e5 2. Nf3 Nc6');
  });

  test('variation previews resolve within the owning solution and disappear when removed', () => {
    const first = line(1, 30, ['e2e4', 'e7e5']);
    const variation = line(2, 20, ['d2d4', 'g8f6']);
    first.variations = [{ id: 7, text: variation.key, moves: variation.moves }];
    const location = { solutionId: 1, variationId: 7, moveIndex: 1 };
    assert.equal(moveAt([first], location), variation.moves[1]);
    assert.equal(moveAt([first], { ...location, variationId: 8 }), undefined);
    assert.equal(moveAt([first], { ...location, moveIndex: 5 }), undefined);
    assert.equal(moveAt([], location), undefined);
  });
});

describe('evaluation resume across a reload', () => {
  afterEach(restoreStubs);

  interface Probe {
    status: 'running' | 'complete' | 'stopped';
    message: string;
    marker: string;
  }

  function installEvaluationDb() {
    const rows = new Map<string, { id: string; engine: string }>();
    const request = <T>(result: T) => {
      const pending = {
        result,
        onsuccess: null as (() => void) | null,
        onupgradeneeded: null as (() => void) | null
      };
      queueMicrotask(() => {
        pending.onupgradeneeded?.();
        pending.onsuccess?.();
      });
      return pending;
    };
    const objectStore = {
      put: (row: { id: string; engine: string }) => rows.set(row.id, row),
      delete: (id: string) => rows.delete(id),
      clear: () => rows.clear(),
      getAll: () => request([...rows.values()]),
      index: () => ({
        getAll: (engine: string) =>
          request([...rows.values()].filter((row) => row.engine === engine))
      })
    };
    const db = {
      createObjectStore: () => ({ createIndex: () => {} }),
      transaction: () => {
        const transaction = {
          objectStore: () => objectStore,
          oncomplete: null as (() => void) | null
        };
        setTimeout(() => transaction.oncomplete?.(), 0);
        return transaction;
      }
    };
    stubGlobal('indexedDB', { open: () => request(db) });
  }

  const restore = (value: unknown) =>
    value && typeof value === 'object' && 'marker' in value
      ? (value as Probe)
      : null;

  test('the visible state is readable at once, keeps the snapshot valid and can be cleared', async () => {
    installEvaluationDb();
    const session = stubGlobal('sessionStorage', memoryStorage());
    stubGlobal('localStorage', memoryStorage());
    const RESUME = 'cv_analysis_resume:probe';
    const open = () => new EvaluationStore<Probe>('probe', restore, () => true);
    const before = stateFingerprint();

    const page = open();
    page.record('pos', { status: 'running', message: '', marker: 'live' });
    assert.equal(session.getItem(RESUME), null);
    page.flush();
    await new Promise((settle) => setTimeout(settle, 5));
    assert.equal(stateFingerprint(), before);
    assert.deepStrictEqual(JSON.parse(session.getItem(RESUME) ?? 'null'), {
      key: 'pos',
      state: {
        status: 'stopped',
        message:
          'The previous search was interrupted. Its result is incomplete; the engine continues from here.',
        marker: 'live'
      }
    });

    const newer: Probe = { status: 'complete', message: '', marker: 'newer' };
    session.setItem(RESUME, JSON.stringify({ key: 'pos', state: newer }));
    assert.deepStrictEqual((await open().load()).get('pos'), newer);

    session.setItem(RESUME, '{not json');
    assert.equal((await open().load()).get('pos')?.marker, 'live');

    session.setItem(RESUME, JSON.stringify({ key: 'other', state: null }));
    assert.equal((await open().load()).has('other'), false);

    session.setItem(RESUME, JSON.stringify({ key: 7, state: newer }));
    assert.deepStrictEqual([...(await open().load()).keys()], ['pos']);

    assert.ok((await evaluationBytes()) > 0);
    await clearEvaluations();
    assert.equal(session.getItem(RESUME), null);
    assert.equal((await open().load()).size, 0);
    assert.equal(await evaluationBytes(), 0);
  });
});

describe('analysis download', () => {
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  const C5 = 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  const NF3 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
  const snapshot = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });
  const play = (tree: AnalysisTree, text: string, fen: string) =>
    appendAnalysisPosition(tree, snapshot(fen), {
      kind: 'move',
      text,
      description: text,
      move: { text, board: parseFEN(fen), fen }
    });
  const header = (fen: string, annotator?: string) =>
    [
      '[Event "ChessViewer analysis"]',
      '[Site "?"]',
      '[Date "????.??.??"]',
      '[Round "?"]',
      '[White "?"]',
      '[Black "?"]',
      '[Result "*"]',
      '[SetUp "1"]',
      `[FEN "${fen}"]`,
      ...(annotator ? [`[Annotator "${annotator}"]`] : [])
    ].join('\n');
  const line = (text: string, score: string) => ({
    id: 1,
    score,
    key: text,
    moves: [{ text, board: parseFEN(E5) }],
    variations: []
  });

  test('a variation draft sits after the branches of the move it replaces', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    const e4 = tree.current;
    tree = play(tree, 'e5', E5);
    const e5 = tree.current;
    tree = play(selectAnalysisNode(tree, e4), 'c5', C5);
    const c5 = tree.current;
    tree = play(selectAnalysisNode(tree, e5), 'Nf3', NF3);
    assert.deepEqual(
      historyRows(tree, tree.nodes[0]!.children[0]!, e5).map((row) => row.kind),
      ['moves', 'branch', 'draft', 'moves']
    );
    assert.deepEqual(historyRows(tree, tree.nodes[0]!.children[0]!, c5).at(2), {
      kind: 'draft',
      move: c5
    });
    assert.equal(draftAnchor(tree, c5), e5);
    assert.equal(draftAnchor(tree, 0), undefined);
    assert.equal(draftAnchor(tree, undefined), undefined);
    assert.equal(
      historyRows(tree, tree.nodes[0]!.children[0]!).some(
        (row) => row.kind === 'draft'
      ),
      false
    );
  });

  test('a new variation starts from the position before the chosen move', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = play(tree, 'e5', E5);
    const e5 = tree.current;
    const e4 = tree.nodes[e5]!.parent!;
    assert.equal(variationStartNode(tree, e5), e4);
    tree = play(
      selectAnalysisNode(tree, variationStartNode(tree, e5)),
      'c5',
      C5
    );
    assert.deepEqual(tree.nodes[e4]!.children, [e5, tree.current]);
    assert.equal(variationStartNode(tree, 0), 0);
    assert.equal(variationStartNode(tree, 999), 999);
  });

  test('the PGN holds the moves, a nested side line and an annotation', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = play(tree, 'e5', E5);
    const e5 = tree.current;
    tree = play(selectAnalysisNode(tree, tree.nodes[e5]!.parent!), 'c5', C5);
    tree = play(selectAnalysisNode(tree, e5), 'Nf3', NF3);
    tree = {
      ...tree,
      nodes: { ...tree.nodes, [e5]: { ...tree.nodes[e5]!, annotation: '?' } }
    };
    assert.equal(
      analysisPgn(tree),
      `${header(START_FEN)}\n\n1. e4 e5 $2 ( 1... c5 ) 2. Nf3 *\n`
    );
  });

  test('a line starting with Black numbers its first move with dots', () => {
    const tree = play(createAnalysisTree(snapshot(E4)), 'e5', E5);
    assert.equal(analysisPgn(tree), `${header(E4)}\n\n1... e5 *\n`);
  });

  test('engine lines follow the current move and renumber the next one', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = play(tree, 'e5', E5);
    const e4 = tree.nodes[tree.current]!.parent!;
    const engine = {
      name: 'Stockfish 18',
      score: '+0.30',
      lines: [line('e5', '+0.30'), line('c5', '+0.40')]
    };
    assert.equal(
      analysisPgn(selectAnalysisNode(tree, e4), engine),
      `${header(START_FEN, 'Stockfish 18')}\n\n1. e4 {Stockfish 18 +0.30; +0.30 e5; +0.40 c5} 1... e5 *\n`
    );
  });

  test('engine lines at the start position come before the first move', () => {
    const tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    assert.equal(
      analysisPgn(selectAnalysisNode(tree, 0), {
        name: 'Stockfish 18',
        score: '',
        lines: []
      }),
      `${header(START_FEN, 'Stockfish 18')}\n\n{Stockfish 18} 1. e4 *\n`
    );
  });

  test('a position edit becomes a comment and the next move is renumbered', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = appendAnalysisPosition(tree, snapshot(E5), {
      kind: 'edit',
      text: 'edit',
      description: 'Pawn {moved}'
    });
    tree = play(tree, 'Nf3', NF3);
    assert.match(
      analysisPgn(tree),
      /\n\n1\. e4 \{Position edit: Pawn {2}moved\} 2\. Nf3 \*\n$/
    );
  });

  test('tag values are escaped and no movetext line passes 80 columns', () => {
    const tree = createAnalysisTree(snapshot(START_FEN));
    const pgn = analysisPgn(tree, {
      name: 'A "quoted" \\ engine',
      score: '',
      lines: Array.from({ length: 12 }, (_, i) => line(`Move${i}`, '+1.00'))
    });
    assert.ok(pgn.includes('[Annotator "A \\"quoted\\" \\\\ engine"]'));
    const movetext = pgn.split('\n\n')[1]!.split('\n');
    assert.ok(movetext.length > 1);
    assert.ok(movetext.every((row) => row.length <= 80));
  });

  test('the Popeye report keeps the position, goal and engine output', () => {
    assert.equal(
      popeyeReport({
        engine: 'Popeye 4.103',
        position: ' BeginProblem\nEndProblem\n',
        stipulation: 'h#3',
        output: '\n1.Ka7 Kb1 #\n'
      }),
      'Popeye 4.103\nStipulation: h#3\n\nPosition:\nBeginProblem\nEndProblem\n\nSolution:\n1.Ka7 Kb1 #\n'
    );
  });
});
