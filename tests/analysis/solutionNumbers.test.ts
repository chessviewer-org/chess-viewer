import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';
import {
  renumbered,
  renumberedLines
} from '@/modules/analysis/session/popeyeLines';
import {
  createAnalysisTree,
  playAnalysisLine
} from '@/modules/analysis/tree/operations';
import { nextNumber } from '@/modules/analysis/tree/presentation';

import { snapshot } from './analysisFixtures';

describe('solutions numbered like the move list', () => {
  test('every move number moves on, nothing else does', () => {
    const output = [
      '',
      '  1.Kb7-a6 Kb4-c5   2.Ka6-a5 Rg8-a8 #',
      '   1...h7-h5',
      '      12.Qg2-g7 # !',
      'a) wKa1 1.x',
      'solution finished. Time = 0.056 s'
    ].join('\n');
    assert.equal(
      renumbered(output, 2),
      [
        '',
        '  3.Kb7-a6 Kb4-c5   4.Ka6-a5 Rg8-a8 #',
        '   3...h7-h5',
        '      14.Qg2-g7 # !',
        'a) wKa1 1.x',
        'solution finished. Time = 0.056 s'
      ].join('\n')
    );
    assert.equal(renumbered('0.5 s 1.5', 3), '0.5 s 1.5');
  });

  test('a line and its variations keep their moves', () => {
    const moves: PreviewMove[] = [];
    const line: SolutionLine = {
      id: 1,
      key: '1...h7-h5',
      moves,
      variations: [{ id: 2, label: '', text: '2.Qg2-g7 #', moves }]
    } as unknown as SolutionLine;
    const [next] = renumberedLines([line], 1);
    assert.equal(next!.key, '2...h7-h5');
    assert.equal(next!.variations[0]!.text, '3.Qg2-g7 #');
    assert.equal(next!.moves, moves);
    assert.equal(next!.variations[0]!.moves, moves);
  });

  test('the next number follows the played move and who answers', () => {
    const start = snapshot('4k3/8/8/8/8/8/8/R3K3 w - - 0 7');
    const passed = (side: string, number: number) =>
      `4k3/8/8/8/8/8/8/R3K3 ${side} - - 0 ${number}`;
    const moves = [passed('b', 7), passed('w', 8), passed('b', 8)].map(
      (fen, index): PreviewMove => ({
        text: `move ${index}`,
        board: start.board,
        fen
      })
    );
    const after = (index: number) =>
      playAnalysisLine(createAnalysisTree(start), moves, index);
    assert.equal(nextNumber(createAnalysisTree(start)), 7);
    assert.equal(nextNumber(after(0), 'b'), 7);
    assert.equal(nextNumber(after(0), 'w'), 8);
    assert.equal(nextNumber(after(0)), 8);
    assert.equal(nextNumber(after(1), 'w'), 8);
    assert.equal(nextNumber(after(2), 'b'), 8);
  });
});
