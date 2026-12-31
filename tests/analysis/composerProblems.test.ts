import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import {
  buildAnalysisInput,
  compositionStipulation,
  DEFAULT_ANALYSIS_SETTINGS
} from 'problemist/popeye';

import { boardsEqual } from '@/lib/chess/boardUpdates';
import { ALL_POPEYE_SOLUTIONS } from '@/lib/engines/core/limits';
import { popeyeStatus } from '@/modules/analysis/session/engineStatus';
import {
  popeyeLines,
  sortPopeyeLines
} from '@/modules/analysis/session/popeyeLines';
import { safeLineArrows } from '@/modules/analysis/session/safeArrows';

import { helpmates, placePieces } from '@tests/support/mateOracle';
import { solvePopeye } from '@tests/support/popeye';
import { POPEYE_PROBLEMS } from '@tests/support/popeyeProblems';

import '@tests/support/domEnvironment';

const problem = (...lines: string[]) =>
  ['BeginProblem', ...lines, 'EndProblem'].join('\n');

const HELPMATE = ['Pieces White Kf6 Qg1 Rb2', 'Pieces Black Kh8 Pa7'];

const helpmatesWithin = (black: string) => {
  const board = placePieces('Kf6 Qg1 Rb2', black);
  return helpmates(board, 2).length + helpmates(board, 4).length;
};

async function solve(source: string) {
  const stipulation = compositionStipulation(source);
  const { output, moves } = await solvePopeye(
    buildAnalysisInput(source, stipulation, {
      ...DEFAULT_ANALYSIS_SETTINGS,
      solutions: ALL_POPEYE_SOLUTIONS
    })
  );
  const { shown: lines, counts } = sortPopeyeLines(
    popeyeLines(output, moves),
    source,
    stipulation
  );
  return {
    lines,
    counts,
    status: popeyeStatus(
      { status: 'complete', elapsedMs: 100 },
      counts,
      0,
      true
    ),
    arrows: safeLineArrows(
      source,
      lines.map((line) => line.moves[0])
    ).map(({ from, to }) => [from.join(''), to.join('')].join('-'))
  };
}

describe('what a composer reads from the real Popeye', () => {
  test('both twins are solved and only the diagram gets arrows', async () => {
    const { lines, status, arrows } = await solve(
      problem('Stipulation h#2', 'Twin Move h8 a8', ...HELPMATE)
    );
    const first = helpmatesWithin('Kh8 Pa7');
    const second = helpmatesWithin('Ka8 Pa7');
    assert.deepEqual([first, second], [412, 39]);
    assert.deepEqual(
      lines.map(({ twin }) => twin),
      [
        ...Array.from({ length: first }, () => 'a)'),
        ...Array.from({ length: second }, () => 'b) bKh8-->a8')
      ]
    );
    assert.equal(status, '451 solutions · 0.1 s');
    assert.deepEqual(arrows, ['10-30', '10-20', '07-17']);
  });

  test('a zero position is never solved itself and gets no arrows', async () => {
    const { lines, arrows } = await solve(
      problem(
        'Stipulation h#2',
        'ZeroPosition Move a7 b7',
        'Twin Move h8 a8',
        ...HELPMATE
      )
    );
    assert.equal(
      lines.length,
      helpmatesWithin('Kh8 Pb7') + helpmatesWithin('Ka8 Pa7')
    );
    assert.deepEqual(arrows, []);
  });

  test('a problem without a solution is not sound because of its tries', async () => {
    const pieces = ['Pieces White Kf3 Qa1 Bc4', 'Pieces Black Kh2 Ph3'];
    const plain = await solve(problem('Stipulation #2', ...pieces));
    assert.equal(plain.status, '0 solutions · 0.1 s');
    const tries = await solve(
      problem('Stipulation #2', 'Option Try', ...pieces)
    );
    assert.equal(tries.status, '0 solutions · 7 tries · 0.1 s');
  });

  test('the key comes before the set play and the tries that surround it', async () => {
    const { source, firstSolution } = POPEYE_PROBLEMS[1];
    const { lines, status, arrows } = await solve(
      source.replace('Pieces White', 'Option SetPlay Try\nPieces White')
    );
    assert.equal(status, '1 solution · 7 tries · 28 set play · 0.1 s');
    assert.equal(lines[0]!.key, firstSolution);
    assert.deepEqual(
      [lines[1], lines[29]].map((line) => line!.key),
      ['1...Sb3-d4', '1.Sc2-d4 ? threat:']
    );
    assert.equal(arrows.length > 0, true);
  });

  test('set play of a direct mate belongs to the twin it was solved for', async () => {
    const { lines, counts } = await solve(
      problem(
        'Stipulation #2',
        'Option SetPlay',
        'Twin Move h3 g3',
        'Pieces White Kc6 Qh3',
        'Pieces Black Ka8 Pa7'
      )
    );
    assert.deepEqual(counts, { solutions: 9, tries: 0, setPlay: 1 });
    const set = lines.find(({ key }) => key.startsWith('1...'));
    assert.deepEqual(
      [set?.twin, set?.key, set?.variations.map(({ text }) => text.trim())],
      ['a)', '1...Ka8-b8', ['2.Qh3-h8 #']]
    );
  });

  test('set play of a helpmate is not a solution, a half-move start is', async () => {
    const pieces = ['Pieces White Kf6 Rb2', 'Pieces Black Kh8 Pa7'];
    const count = async (...head: string[]) =>
      (await solve(problem(...head, ...pieces))).counts;
    assert.deepEqual(await count('Stipulation h#2', 'Option SetPlay'), {
      solutions: 33,
      tries: 0,
      setPlay: 6
    });
    for (const options of [[], ['Option SetPlay']])
      assert.deepEqual(await count('Stipulation h#1.5', ...options), {
        solutions: 6,
        tries: 0,
        setPlay: 0
      });
  });

  for (const { id, source } of POPEYE_PROBLEMS)
    test(`the solution of ${id} starts from its diagram`, async () => {
      const { lines } = await solve(source);
      const first = lines[0]?.moves[0]?.animation;
      assert.ok(first);
      assert.equal(boardsEqual(first.before, parseFEN(source)), true);
    });
});
