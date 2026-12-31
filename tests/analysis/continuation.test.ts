import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildAnalysisInput,
  compositionStipulation,
  DEFAULT_ANALYSIS_SETTINGS,
  type PopeyeMove
} from 'problemist/popeye';

import type { SolutionLine } from '@/lib/engines/core/types';
import {
  buildContinuationInput,
  replyOutput
} from '@/lib/engines/popeye/continuation';
import {
  popeyeLines,
  refutationsFirst
} from '@/modules/analysis/session/popeyeLines';
import { problemProgress } from '@/modules/analysis/tree/continuation';
import {
  createAnalysisTree,
  playAnalysisLine
} from '@/modules/analysis/tree/operations';
import { solverPosition } from '@/modules/analysis/tree/solverPosition';

import { solvePopeye } from '@tests/support/popeye';

import { snapshot } from './analysisFixtures';

const SETTINGS = {
  ...DEFAULT_ANALYSIS_SETTINGS,
  solutions: 1000,
  variations: true,
  threats: false
};

const problem = (stipulation: string, white: string, black: string) =>
  `BeginProblem\nStipulation ${stipulation}\nPieces White ${white}\nPieces Black ${black}\nEndProblem`;

const start = (fen: string) => createAnalysisTree(snapshot(fen));

async function solve(tree: ReturnType<typeof start>): Promise<SolutionLine[]> {
  const fen = solverPosition(tree);
  const progress = problemProgress(tree);
  if (progress.state === 'open') {
    const { output, moves } = await solvePopeye(
      buildAnalysisInput(fen, compositionStipulation(fen), SETTINGS)
    );
    return popeyeLines(output, moves);
  }
  assert.equal(progress.state, 'continued');
  const { continuation } = progress;
  const { output, moves } = await solvePopeye(
    buildContinuationInput(fen, continuation, SETTINGS)
  );
  return popeyeLines(
    continuation.keyword === 'sstipulation'
      ? replyOutput(output, 'refutes')
      : output,
    moves
  );
}

const names = (moves: ReadonlyArray<{ text: string }>) =>
  moves.map(({ text }) => text).join(' ');

const labelOf = (tree: ReturnType<typeof start>) => {
  const progress = problemProgress(tree);
  return progress.state === 'continued'
    ? `${progress.continuation.turn} ${progress.continuation.label}`
    : progress.state;
};

describe('solving on from a played move', () => {
  for (const [fen, labels] of [
    [
      problem('h#2', 'Kb4 Rg8 Bh6', 'Kb7 Pe6 Pg6'),
      ['w h#1.5', 'b h#1', 'w h#0.5', 'finished']
    ],
    [problem('ser-h#2', 'Kb6 Rh1', 'Kd8'), ['b ser-h#1', 'w h#0.5', 'finished']]
  ] as const)
    test(`${compositionStipulation(fen)}: the rest of the solution is found after every move`, async () => {
      const [solution] = await solve(start(fen));
      assert.ok(solution, 'the problem must have a solution');
      assert.equal(solution.moves.length, labels.length);
      for (const [index, label] of labels.entries()) {
        const tree = playAnalysisLine(start(fen), solution.moves, index);
        assert.equal(labelOf(tree), label);
        if (label === 'finished') continue;
        const rest = names(solution.moves.slice(index + 1));
        assert.ok(
          (await solve(tree)).some(({ moves }) => names(moves) === rest),
          `${rest} must follow`
        );
      }
    });

  test('after the key every defence stands with its mates', async () => {
    const fen = problem('#2', 'Kf6 Qg2 Rb1', 'Kh8 Ph7 Bc8');
    const keys = await solve(start(fen));
    const key = keys.find(({ moves }) => names(moves) === 'Rb1-b8')!;
    const tree = playAnalysisLine(start(fen), key.moves, 0);
    assert.equal(labelOf(tree), 'b #1');
    const replies = await solve(tree);
    const mates = Object.fromEntries(
      replies.map(({ key, variations }) => [
        key,
        variations.map(({ text }) => text.trim())
      ])
    );
    assert.deepEqual(mates['1...h7-h6'], ['2.Qg2-g7 #']);
    assert.equal(
      Object.keys(mates).every((text) => !text.includes('refutes')),
      true
    );
    const [defence] = replies.find(({ key }) => key === '1...h7-h6')!.moves;
    const answered = playAnalysisLine(tree, [defence!], 0);
    assert.equal(labelOf(answered), 'w #1');
    assert.deepEqual(
      (await solve(answered)).map(({ moves }) => names(moves)),
      ['Qg2-g7']
    );
  });

  test('a wrong first move shows what refutes it, even with check', async () => {
    const fen = problem('#2', 'Kf7 Qg2 Rb1', 'Kh8 Ph7 Bc8');
    const board = snapshot(fen).board;
    const waiting = board.map((rank) => [...rank]);
    waiting[7]![1] = '';
    waiting[7]![0] = 'R';
    const pass: PopeyeMove = {
      text: 'Rb1-a1',
      board: waiting,
      animation: { before: board, motions: [] },
      intent: { from: 57, to: 56, capture: -1, via: -1, exchange: false }
    };
    const replies = await solve(playAnalysisLine(start(fen), [pass], 0));
    const refuting = replies.filter(({ key }) => key.endsWith('refutes'));
    assert.deepEqual(
      refuting.map(({ moves }) => names(moves)),
      ['Bc8-e6']
    );
    assert.equal(refuting[0]!.key, '1...Bc8-e6 + refutes');
    assert.equal(refuting[0]!.variations.length, 0);
    const sorted = refutationsFirst(replies);
    assert.equal(sorted[0], refuting[0]);
    assert.deepEqual(
      sorted.slice(1),
      replies.filter((line) => line !== refuting[0])
    );
  });
});

describe('what remains of a stipulation', () => {
  const index = (square: string) =>
    (8 - Number(square[1])) * 8 + square.charCodeAt(0) - 97;
  const after = (stipulation: string, line: string, option = '') => {
    let tree = start(
      `BeginProblem\n${stipulation}\n${option}Pieces White Ka1\nPieces Black Kh8\nEndProblem`
    );
    for (const text of line.split(' ')) {
      const { board } = tree.nodes[tree.current]!.position;
      const [from, to] = [index(text.slice(0, 2)), index(text.slice(2))];
      const next = board.map((rank) => [...rank]);
      next[to >> 3]![to % 8] = next[from >> 3]![from % 8]!;
      next[from >> 3]![from % 8] = '';
      const move: PopeyeMove = {
        text,
        board: next,
        animation: { before: board, motions: [] },
        intent: { from, to, capture: -1, via: -1, exchange: false }
      };
      tree = playAnalysisLine(tree, [move], 0);
    }
    return tree;
  };
  const W = 'a1a2';
  const WB = 'a1a2 h8h7';
  const WBW = 'a1a2 h8h7 a2a3';
  const B = 'h8h7';
  const BW = 'h8h7 a1a2';

  for (const [stipulation, line, expected] of [
    ['#3', W, 'b #2'],
    ['#3', WB, 'w #2'],
    ['#3', B, 'w #2'],
    ['=2', W, 'b =1'],
    ['#1', W, 'finished'],
    ['#2', WBW, 'finished'],
    ['s#2', W, 'waiting'],
    ['s#2', WB, 'w s#1'],
    ['s#1', W, 'waiting'],
    ['s#1', WB, 'finished'],
    ['r#2', WB, 'w r#1'],
    ['exact-#3', WB, 'w exact-#2'],
    ['exact-#3', W, 'waiting'],
    ['h#3', B, 'w h#2.5'],
    ['h#2.5', W, 'b h#2'],
    ['h=2', BW, 'b h=1'],
    ['hzd42', B, 'w hzd41.5'],
    ['hs#2', W, 'b hs#1.5'],
    ['hs#2', WB, 'w hs#1'],
    ['hs#1', W, 'waiting'],
    ['ser-#3', 'a1a2 a2a3', 'w ser-#1'],
    ['ser-#2', 'a1a2 a2a3', 'finished'],
    ['ser-s#1', W, 'waiting'],
    ['ser-h#1', BW, 'finished'],
    ['a=>b', W, 'open'],
    ['dia3.0', W, 'open'],
    ['pser-#3', W, 'open']
  ] as const)
    test(`${stipulation} after ${line} is ${expected}`, () => {
      assert.equal(
        labelOf(after(`Stipulation ${stipulation}`, line)),
        expected
      );
    });

  test('the count begins at the number the position carries', () => {
    const late = after('Stipulation #3\nRemark ChessViewerFEN w - - 0 7', WB);
    assert.equal(labelOf(late), 'w #2');
  });

  test('swapped colours continue in pairs and wait between them', () => {
    const option = 'Option HalfDuplex\n';
    assert.equal(labelOf(after('Stipulation #2', B, option)), 'waiting');
    assert.equal(labelOf(after('Stipulation #2', BW, option)), 'b #1');
  });

  test('a structured stipulation is left as the author wrote it', () => {
    assert.equal(labelOf(after('SStipulation white 5s[#]', W)), 'open');
  });

  test('the reply is asked with the structured stipulation of Popeye', () => {
    const progress = problemProgress(after('Stipulation #3', W));
    assert.deepEqual(progress, {
      state: 'continued',
      continuation: {
        keyword: 'sstipulation',
        value: 'black 4da[#]',
        label: '#2',
        turn: 'b'
      }
    });
  });
});

describe('the input of a continuation', () => {
  const REPLY = {
    keyword: 'sstipulation',
    value: 'black 2da[#]',
    label: '#1',
    turn: 'b'
  } as const;
  const quiet = { ...SETTINGS, variations: false, threats: true };
  const HELP = { ...REPLY, keyword: 'stipulation', value: 'h#1.5' } as const;

  test('replies always list variations and never threats', () => {
    const fen = problem('#2', 'Ka1', 'Kh8');
    const reply = buildContinuationInput(fen, REPLY, quiet);
    assert.match(reply, /^sstipulation black 2da\[#\]$/im);
    assert.doesNotMatch(reply, /^stipulation/im);
    assert.match(reply, /MaxSolutions 1000 Variation NoThreat$/m);
    assert.match(
      buildContinuationInput(fen, HELP, quiet),
      /MaxSolutions 1000$/m
    );
  });

  test('a position in check is judged by who is really to move', () => {
    const check = problem('#2', 'Ka1 Rh1', 'Kh8');
    assert.doesNotThrow(() => buildContinuationInput(check, REPLY, quiet));
    assert.throws(
      () => buildContinuationInput(check, { ...HELP, turn: 'w' }, quiet),
      /Black is in check/
    );
    assert.throws(
      () => buildContinuationInput('nonsense', REPLY, quiet),
      /Enter a valid position first/
    );
  });

  test('a condition may allow a check the usual rules forbid', () => {
    const fen = problem('#2', 'Ka1 Rh1', 'Kh8').replace(
      'Pieces White',
      'Condition Circe\nPieces White'
    );
    assert.doesNotThrow(() =>
      buildContinuationInput(fen, { ...HELP, turn: 'w' }, quiet)
    );
  });

  test('pieces without rules are refused before the engine starts', () => {
    assert.throws(
      () =>
        buildContinuationInput('4k3/8/8/8/8/8/8/*1Q3K3 w - - 0 1', HELP, quiet),
      /Use named fairy pieces for solving/
    );
  });

  test('a plain FEN keeps its castling rights', () => {
    assert.match(
      buildContinuationInput('4k3/8/8/8/8/8/8/R3K2R w K - 0 1', HELP, quiet),
      /NoCastling a1h8a8/
    );
  });
});
