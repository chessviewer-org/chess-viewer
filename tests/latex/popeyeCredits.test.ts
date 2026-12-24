import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  parseBulkInput,
  splitPopeyeCredits
} from '@/modules/latex/project/positions';

const problem = (...lines: string[]) =>
  [
    'BeginProblem',
    ...lines,
    'Pieces White Kf6 Qg6 Black Kh8',
    'EndProblem'
  ].join('\n');

test('only credits leave the problem text, other commands stay in it', () => {
  const { fen, credits } = splitPopeyeCredits(
    problem('Author A. Kraemer', 'Stipulation h#2', 'Condition Circe')
  );
  assert.deepEqual(credits, { author: 'A. Kraemer', stipulation: 'h#2' });
  assert.match(fen, /Condition Circe/i);
  assert.doesNotMatch(fen, /Kraemer|h#2/);
});

test('a problem without its end line does not swallow the next position', () => {
  const next = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
  const positions = parseBulkInput(
    `BeginProblem\n${next}\n8/8/8/8/8/8/4k3/4K1R1 w - - 0 1`
  );
  assert.deepEqual(
    positions.map(({ fen }) => fen),
    [next, '8/8/8/8/8/8/4k3/4K1R1 w - - 0 1']
  );
});
