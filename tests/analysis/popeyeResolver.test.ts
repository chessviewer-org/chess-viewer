import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import type { PopeyeMove } from 'problemist/popeye';

import {
  buildMoveInput,
  matchingMoves,
  PopeyeMoveResolver
} from '@/lib/engines/popeye/moves';

import { restoreStubs, stubGlobal } from '@tests/support/globals';
import { runPopeye } from '@tests/support/popeye';

class FakeWorker {
  static created: FakeWorker[] = [];
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  inputs: unknown[] = [];
  constructor() {
    FakeWorker.created.push(this);
  }
  postMessage(value: unknown) {
    this.inputs.push(value);
  }
  terminate() {
    this.terminated = true;
  }
  emit(value: unknown) {
    this.onmessage?.({ data: value } as MessageEvent<unknown>);
  }
  finish(text: string) {
    this.emit({ type: 'ready' });
    this.emit({ type: 'output', text, moves: [] });
    this.emit({ type: 'done' });
  }
}

describe('PopeyeMoveResolver', () => {
  afterEach(() => {
    FakeWorker.created = [];
    restoreStubs();
  });

  const install = () => stubGlobal('Worker', FakeWorker);

  test('a finished search is cached per position, side and previous move', async () => {
    install();
    const resolver = new PopeyeMoveResolver();
    const first = resolver.resolve(STARTING_FEN, 'w', 52, 36);
    const worker = FakeWorker.created[0]!;
    worker.finish('1.e2-e4');
    assert.deepEqual(await first, []);
    assert.equal(worker.terminated, true);
    const [sent] = worker.inputs as Array<{ input: string; memoryMb: number }>;
    assert.match(sent!.input, /stipulation ~1/i);
    assert.equal(sent!.memoryMb, 16);
    assert.deepEqual(await resolver.resolve(STARTING_FEN, 'w', 51, 35), []);
    assert.equal(FakeWorker.created.length, 1);
    const black = resolver.resolve(STARTING_FEN, 'b', 12, 28);
    assert.equal(FakeWorker.created.length, 2);
    FakeWorker.created[1]!.finish('');
    await black;
  });

  test('a move that gives check says so, for both sides', async () => {
    install();
    const texts = async (side: 'w' | 'b', fen: string) => {
      const asked = new PopeyeMoveResolver().legalMoves(fen, side);
      const { output, moves } = await runPopeye(buildMoveInput(fen, side));
      const worker = FakeWorker.created.at(-1)!;
      worker.emit({ type: 'ready' });
      worker.emit({ type: 'output', text: output, moves });
      worker.emit({ type: 'done' });
      return (await asked).map(({ text }) => text);
    };
    const white = await texts(
      'w',
      'BeginProblem\nCondition Circe\nPieces White Ke1 Rh1\nPieces Black Kh8 Sh5\nEndProblem'
    );
    assert.deepEqual(
      white.filter((text) => text.endsWith('+')),
      ['Rh1*h5[+bSg8] +']
    );
    assert.ok(white.includes('Rh1-h4'));
    const black = await texts('b', '7k/8/8/7r/8/8/8/5K2 b - - 0 1');
    assert.deepEqual(
      black.filter((text) => text.endsWith('+')),
      ['Rh5-h1 +', 'Rh5-f5 +']
    );
    assert.ok(black.includes('Rh5-h2'));
  });

  test('pieces without rules are refused before the engine starts', () => {
    assert.throws(
      () => buildMoveInput('4k3/8/8/8/8/8/8/*1Q3K3 w - - 0 1', 'w'),
      /Use named fairy pieces for solving/
    );
  });

  test('a partial or failed search is reported instead of trusted', async () => {
    install();
    const resolver = new PopeyeMoveResolver();
    const partial = resolver.resolve(STARTING_FEN, 'w', 52, 36);
    FakeWorker.created[0]!.finish('Partial solution');
    await assert.rejects(
      partial,
      /^Error: Popeye could not check this move\.$/
    );
    const failed = resolver.resolve(STARTING_FEN, 'w', 52, 36);
    FakeWorker.created[1]!.emit({ type: 'error', text: 'engine broke' });
    await assert.rejects(failed, /^Error: engine broke$/);
    assert.equal(FakeWorker.created[1]!.terminated, true);
  });

  test('a new request or cancel aborts the pending search', async () => {
    install();
    const resolver = new PopeyeMoveResolver();
    const first = resolver.resolve(STARTING_FEN, 'w', 52, 36);
    const second = resolver.resolve(STARTING_FEN, 'b', 12, 28);
    await assert.rejects(first, {
      name: 'AbortError',
      message: 'Position changed'
    });
    assert.equal(FakeWorker.created[0]!.terminated, true);
    resolver.cancel();
    await assert.rejects(second, { name: 'AbortError' });
    assert.equal(FakeWorker.created[1]!.terminated, true);
    resolver.cancel();
  });

  test('an invalid position never starts a worker', async () => {
    install();
    await assert.rejects(
      new PopeyeMoveResolver().resolve('8/8/8/9/8/8/8/8 w - - 0 1', 'w', 0, 1),
      /^Error: Enter a valid position first\.$/
    );
    assert.equal(FakeWorker.created.length, 0);
  });

  test('a move is given up after five seconds', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    install();
    const pending = new PopeyeMoveResolver().resolve(STARTING_FEN, 'w', 52, 36);
    let failure: unknown = null;
    pending.catch((error: unknown) => {
      failure = error;
    });
    const [worker] = FakeWorker.created;
    worker!.emit({ type: 'ready' });
    t.mock.timers.tick(4999);
    await Promise.resolve();
    assert.equal(worker!.terminated, false);
    t.mock.timers.tick(1);
    await assert.rejects(pending, /Time limit reached/);
    assert.ok(failure instanceof Error);
    assert.equal(worker!.terminated, true);
  });

  test('a move is found by its square, its passage or an exchange', () => {
    const move = (text: string, intent: object) =>
      ({ text, intent }) as unknown as PopeyeMove;
    const moves = [
      move('direct', { from: 1, to: 2 }),
      move('elsewhere', { from: 1, to: 3 }),
      move('passage', { from: 1, to: 5, via: 2 }),
      move('swap', { from: 2, to: 1, exchange: true }),
      move('back', { from: 2, to: 1 }),
      move('other swap', { from: 3, to: 1, exchange: true })
    ];
    assert.deepEqual(
      matchingMoves(moves, 1, 2).map(({ text }) => text),
      ['direct', 'passage', 'swap']
    );
  });

  test('only options that change legality are passed on', () => {
    const problem = (option: string) =>
      [
        'BeginProblem',
        `Option ${option}`,
        'Pieces White Ka1',
        'Pieces Black Kh8',
        'EndProblem'
      ].join('\n');
    const options = (option: string, side: 'w' | 'b' = 'w') =>
      buildMoveInput(problem(option), side).match(/^option.*$/gim);
    assert.deepEqual(options('Variation'), ['option NoBoard']);
    assert.deepEqual(options('Variation', 'b'), ['option NoBoard HalfDuplex']);
    assert.deepEqual(options('NoWk Variation'), [
      'option NoWk',
      'option NoBoard'
    ]);
  });
});
