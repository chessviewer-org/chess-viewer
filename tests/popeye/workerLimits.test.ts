import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const RUNNER = fileURLToPath(
  new URL('../support/popeyeWorkerRunner.mjs', import.meta.url)
);

interface WorkerRun {
  types: string[];
  last: unknown;
  text: string;
  positions: number;
}

async function solveInWorker(stipulation: string): Promise<WorkerRun> {
  const input = [
    'BeginProblem',
    `Stipulation ${stipulation}`,
    'Pieces White Kf6 Rb2',
    'Pieces Black Kh8 Pa7',
    'Option NoBoard MaxSolutions 1000000 Variation',
    'EndProblem'
  ].join('\n');
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [RUNNER, input],
    { timeout: 30_000, maxBuffer: 16 * 1024 * 1024 }
  );
  return JSON.parse(stdout) as WorkerRun;
}

const matesIn = (text: string) => text.match(/#$/gm)?.length;

describe('the worker that runs Popeye', () => {
  test('hands over hundreds of solutions with all their positions', async () => {
    const { types, last, text, positions } = await solveInWorker('h#2.5');
    assert.deepEqual(types, ['ready', 'output', 'done']);
    assert.deepEqual(last, { type: 'done' });
    assert.equal(matesIn(text), 546);
    assert.equal(positions, 6 * 3 + 540 * 5);
  });

  test('stops at its position limit without an error or a loss', async () => {
    const { types, last, text, positions } = await solveInWorker('h#3.5');
    assert.deepEqual(types, ['ready', 'output', 'limit']);
    assert.deepEqual(last, { type: 'limit' });
    assert.equal(positions, 16_384);
    assert.ok(matesIn(text)! > 2000);
  });
});
