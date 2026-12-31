import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildAnalysisInput,
  compositionStipulation,
  DEFAULT_ANALYSIS_SETTINGS,
  type PopeyeMove
} from 'problemist/popeye';

import { buildMoveInput, matchingMoves } from '@/lib/engines/popeye/moves';
import { currentNode } from '@/modules/analysis/tree/nodes';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree,
  playAnalysisLine
} from '@/modules/analysis/tree/operations';
import { solverPosition } from '@/modules/analysis/tree/solverPosition';
import { sideToMove } from '@/modules/analysis/tree/turns';

import { solvePopeye } from '@tests/support/popeye';

import { snapshot } from './analysisFixtures';

const index = (square: string) =>
  (8 - Number(square[1])) * 8 + square.charCodeAt(0) - 97;

const problem = (...lines: string[]) =>
  ['BeginProblem', 'Stipulation ~1', ...lines, 'EndProblem'].join('\n');

const optionsOf = (fen: string) => fen.match(/^option.*$/gim) ?? [];

async function play(fen: string, line: string) {
  let tree = createAnalysisTree(snapshot(fen));
  for (const text of line.split(' ').filter(Boolean)) {
    const { metadata } = currentNode(tree).position;
    const { moves } = await solvePopeye(
      buildMoveInput(solverPosition(tree), sideToMove(metadata))
    );
    const [move] = matchingMoves(
      moves,
      index(text.slice(0, 2)),
      index(text.slice(2))
    );
    assert.ok(move, `${text} must be legal`);
    tree = playAnalysisLine(tree, [move], 0);
  }
  return tree;
}

async function legal(tree: Awaited<ReturnType<typeof play>>) {
  const { metadata } = currentNode(tree).position;
  const { moves } = await solvePopeye(
    buildMoveInput(solverPosition(tree), sideToMove(metadata))
  );
  return moves.map(({ text }) => text.trim());
}

const castles = (moves: string[]) =>
  moves.filter((text) => text.startsWith('0-0')).sort();

const ROOKS = ['Pieces White Ke1 Ra1 Rh1', 'Pieces Black Kb7'];

describe('the position the solver is asked about', () => {
  test('a fresh problem is passed on as it was written', async () => {
    const fen = problem('Option NoCastling a1', ...ROOKS);
    const tree = await play(fen, '');
    assert.equal(solverPosition(tree), analysisNodeFen(currentNode(tree)));
    assert.deepEqual(castles(await legal(tree)), ['0-0']);
  });

  for (const [line, expected] of [
    ['', ['0-0', '0-0-0']],
    ['h1g1 b7b6 g1h1 b6b7', ['0-0-0']],
    ['a1b1 b7a7 b1a1 a7b7', ['0-0']],
    ['e1e2 b7b6 e2e1 b6b7', []]
  ] as const)
    test(`castling after ${line || 'no move'}`, async () => {
      const tree = await play(problem(...ROOKS), line);
      assert.deepEqual(castles(await legal(tree)), expected);
    });

  test('every home square is remembered by its own name', () => {
    const at = snapshot('r3k2r/8/8/8/8/8/8/R3K2R w - - 0 1').board;
    for (const square of ['a1', 'e1', 'h1', 'a8', 'e8', 'h8']) {
      const from = index(square);
      const to = 24 + (from % 8);
      const board = at.map((rank) => [...rank]);
      board[3]![to % 8] = board[from >> 3]![from % 8]!;
      board[from >> 3]![from % 8] = '';
      const tree = playAnalysisLine(
        createAnalysisTree(
          snapshot(
            problem('Pieces White Ke1 Ra1 Rh1', 'Pieces Black Ke8 Ra8 Rh8')
          )
        ),
        [
          {
            text: square,
            board,
            intent: { from, to, capture: -1, via: -1, exchange: false }
          } as PopeyeMove
        ],
        0
      );
      assert.deepEqual(optionsOf(solverPosition(tree)), [
        `option NoCastling ${square}`
      ]);
    }
  });

  test('a plain FEN carries its rights itself', async () => {
    const tree = await play('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'h1g1');
    assert.equal(solverPosition(tree), '4k3/8/8/8/8/8/8/4K1R1 b - - 1 1');
  });

  test('a rook lost earlier and one the author barred are both kept', async () => {
    const tree = await play(
      problem('Option NoCastling a1', ...ROOKS),
      'h1g1 b7b6 g1h1 b6b7'
    );
    assert.deepEqual(optionsOf(solverPosition(tree)), [
      'option NoCastling a1h1'
    ]);
    assert.deepEqual(castles(await legal(tree)), []);
  });

  test('a rook reborn at home by Circe may castle again', async () => {
    const tree = await play(
      problem(
        'Condition Circe',
        'Pieces White Ke1 Rh1',
        'Pieces Black Kb7 Bb1'
      ),
      'h1h7 b1h7'
    );
    assert.deepEqual(optionsOf(solverPosition(tree)), []);
  });

  test('a pawn may be taken in passing only at once', async () => {
    const fen = problem('Pieces White Ke1 Pe2', 'Pieces Black Kb7 Pd4');
    const passing = (moves: string[]) =>
      moves.filter((text) => text.includes('ep'));
    const once = await play(fen, 'e2e4');
    assert.deepEqual(optionsOf(solverPosition(once)), [
      'option EnPassant e2e3e4'
    ]);
    assert.deepEqual(passing(await legal(once)), ['d4*e3 ep.']);
    const later = await play(fen, 'e2e4 b7b6 e1e2');
    assert.deepEqual(optionsOf(solverPosition(later)), [
      'option NoCastling e1'
    ]);
    assert.deepEqual(passing(await legal(later)), []);
  });

  test("the author's passing right ends with the first move", async () => {
    const tree = await play(
      problem(
        'Option NoWk EnPassant d7d6d5 Variation',
        'Pieces White Pe5',
        'Pieces Black Kb7 Pd5'
      ),
      'e5e6'
    );
    assert.deepEqual(optionsOf(solverPosition(tree)), [
      'option NoWk',
      'option Variation'
    ]);
  });

  test('an edited position forgets the moves before it', async () => {
    const played = await play(problem(...ROOKS), 'h1g1 b7b6 g1h1');
    const edited = appendAnalysisPosition(played, snapshot(problem(...ROOKS)));
    assert.deepEqual(optionsOf(solverPosition(edited)), []);
  });

  test('the text of the problem never shows what only the solver needs', async () => {
    const tree = await play(problem(...ROOKS), 'h1g1');
    assert.deepEqual(optionsOf(analysisNodeFen(currentNode(tree))), []);
    const asked = solverPosition(tree);
    assert.match(
      buildAnalysisInput(
        asked,
        compositionStipulation(asked),
        DEFAULT_ANALYSIS_SETTINGS
      ),
      /NoCastling h1/
    );
  });
});
