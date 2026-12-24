import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  analysisProblemError,
  decodePreviewMove,
  type PopeyeMove
} from 'problemist/popeye';

import type { PreviousMove } from '@/lib/engines/popeye/moves';

const RUNNER = fileURLToPath(new URL('./popeyeRunner.mjs', import.meta.url));

export interface PopeyeSolution {
  output: string;
  moves: PopeyeMove[];
}

interface PopeyeRun {
  code: number;
  output: string;
  moves: unknown[];
}

export async function runPopeye(
  input: string,
  previousMove?: unknown
): Promise<PopeyeRun> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [RUNNER, input, ...(previousMove ? [JSON.stringify(previousMove)] : [])],
    { timeout: 20_000, maxBuffer: 16 * 1024 * 1024 }
  );
  return JSON.parse(stdout) as PopeyeRun;
}

export async function solvePopeye(
  input: string,
  previousMove?: PreviousMove
): Promise<PopeyeSolution> {
  const result = await runPopeye(input, previousMove);
  assert.equal(result.code, 0, result.output);
  assert.equal(analysisProblemError(result.output), undefined, result.output);
  const moves = result.moves.map((move, index) => {
    const decoded = decodePreviewMove(move);
    assert.ok(decoded, `native move ${index} must decode`);
    return decoded;
  });
  return { output: result.output, moves };
}
