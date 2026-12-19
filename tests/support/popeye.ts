import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import type { PreviousMove } from '@/lib/engines/popeye/moves';
import {
  analysisProblemError,
  decodePreviewMove,
  type PopeyeMove
} from '@/lib/engines/popeye/output';

const RUNNER = fileURLToPath(new URL('./popeyeRunner.mjs', import.meta.url));

export interface PopeyeSolution {
  output: string;
  moves: PopeyeMove[];
}

export async function solvePopeye(
  input: string,
  previousMove?: PreviousMove
): Promise<PopeyeSolution> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [RUNNER, input, ...(previousMove ? [JSON.stringify(previousMove)] : [])],
    { timeout: 20_000, maxBuffer: 16 * 1024 * 1024 }
  );
  const result = JSON.parse(stdout) as {
    code: number;
    output: string;
    moves: unknown[];
  };
  assert.equal(result.code, 0, result.output);
  assert.equal(analysisProblemError(result.output), undefined, result.output);
  const moves = result.moves.map((move, index) => {
    const decoded = decodePreviewMove(move);
    assert.ok(decoded, `native move ${index} must decode`);
    return decoded;
  });
  return { output: result.output, moves };
}
