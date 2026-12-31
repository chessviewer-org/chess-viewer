import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { parseFEN, positionContext, serializePosition } from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';

import { PopeyeMoveResolver } from '@/lib/engines/popeye/moves';
import type { ChessBoard } from '@/lib/types';
import { usePopeyeMoves } from '@/modules/analysis/hooks/usePopeyeMoves';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { deferred, nextTask } from '@tests/support/globals';

import { AFTER_D4_FEN, AFTER_E4_FEN } from './engineSessionSetup';

describe('usePopeyeMoves', () => {
  const afterE4 = parseFEN(AFTER_E4_FEN);
  const afterD4 = parseFEN(AFTER_D4_FEN);
  const startBoard = parseFEN(STARTING_FEN);
  const candidate = (board: ChessBoard, to: number): PopeyeMove => ({
    text: 'move',
    board,
    intent: { from: to + 16, to, capture: 0, via: 0, exchange: false }
  });
  const E4 = candidate(afterE4, 36);
  const D4 = candidate(afterD4, 35);

  interface Calls {
    resolve: unknown[][];
    cancel: number;
  }

  function resolver(
    t: TestContext,
    answer: (side: 'w' | 'b') => Promise<PopeyeMove[]>
  ): Calls {
    const calls: Calls = { resolve: [], cancel: 0 };
    t.mock.method(
      PopeyeMoveResolver.prototype,
      'resolve',
      (...args: unknown[]) => {
        calls.resolve.push(args);
        return answer(args[1] as 'w' | 'b');
      }
    );
    t.mock.method(PopeyeMoveResolver.prototype, 'cancel', () => {
      calls.cancel++;
    });
    return calls;
  }

  interface Position {
    active: boolean;
    turnOpen: boolean;
    fen: string;
    board: ChessBoard;
    previousMove?: { from: number; to: number };
  }

  const START: Position = {
    active: true,
    turnOpen: true,
    fen: STARTING_FEN,
    board: startBoard
  };

  function mount(
    commits: Array<[PopeyeMove, string]>,
    notes: Array<[string, string]>,
    position: Position = START
  ) {
    return renderHook(
      (p: Position) =>
        usePopeyeMoves({
          ...p,
          solverFen: serializePosition(p.board, positionContext(p.fen)),
          onCommit: (move, fen) => commits.push([move, fen]),
          onNotify: (message, type) => notes.push([message, type])
        }),
      position
    );
  }

  const startContext = positionContext(STARTING_FEN);
  const e4Context = positionContext(AFTER_E4_FEN.replace('-', 'e3'));
  const d4Context = positionContext(AFTER_D4_FEN.replace('-', 'd3'));
  const settle = () => actAsync(nextTask);

  test('commits a single unambiguous move with the serialized resulting position', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(calls.resolve, [
      [serializePosition(startBoard, startContext), 'w', 52, 36, undefined]
    ]);
    assert.deepEqual(commits, [[E4, serializePosition(afterE4, e4Context)]]);
    assert.equal(hook.current.pending, false);
    assert.deepEqual(hook.current.choices, []);
    assert.equal(hook.current.previousMove, undefined);
    hook.unmount();
  });

  test('asks for the black side when a black piece moves', async (t) => {
    const calls = resolver(t, () => Promise.resolve([]));
    const hook = mount([], []);
    await actAsync(() => hook.current.move(1, 4, 3, 4));
    assert.deepEqual(
      calls.resolve.map((args) => [args[1], args[2], args[3]]),
      [['b', 12, 28]]
    );
    hook.unmount();
  });

  test('a neutral piece is resolved for both sides and the candidates are merged', async (t) => {
    const calls = resolver(t, (side) =>
      Promise.resolve(side === 'w' ? [E4] : [D4])
    );
    const commits: Array<[PopeyeMove, string]> = [];
    const board = startBoard.map((rank) => [...rank]);
    board[6]![4] = 'nP';
    const hook = mount(commits, [], { ...START, board });
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(
      calls.resolve.map((args) => args[1]),
      ['w', 'b']
    );
    assert.deepEqual(commits, []);
    assert.deepEqual(hook.current.choices, [E4, D4]);
    hook.unmount();
  });

  test('identical candidate boards collapse to one commit', async (t) => {
    const duplicate = { ...E4, text: 'again' };
    resolver(t, () => Promise.resolve([E4, duplicate]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(commits, [
      [duplicate, serializePosition(afterE4, e4Context)]
    ]);
    assert.deepEqual(hook.current.choices, []);
    hook.unmount();
  });

  test('ambiguous results are offered as choices and choosing one commits it', async (t) => {
    resolver(t, () => Promise.resolve([E4, D4]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(hook.current.choices, [E4, D4]);
    assert.deepEqual(commits, []);
    assert.equal(hook.current.pending, false);
    actSync(() => hook.current.choose(D4));
    assert.deepEqual(commits, [[D4, serializePosition(afterD4, d4Context)]]);
    assert.deepEqual(hook.current.choices, []);
    hook.unmount();
  });

  test('no legal candidate leaves everything unchanged', async (t) => {
    resolver(t, () => Promise.resolve([]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(commits, []);
    assert.deepEqual(hook.current.choices, []);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('an empty source square or an inactive board never reaches the solver', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const hook = mount([], []);
    await actAsync(() => hook.current.move(4, 4, 3, 4));
    assert.deepEqual(calls.resolve, []);
    assert.equal(hook.current.pending, false);
    hook.rerender({ ...START, active: false });
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(calls.resolve, []);
    hook.unmount();
  });

  test('pending is true while the solver runs', async (t) => {
    const answer = deferred<PopeyeMove[]>();
    resolver(t, () => answer.promise);
    const hook = mount([], []);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    assert.equal(hook.current.pending, true);
    answer.resolve([]);
    await actAsync(() => running);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('an answer arriving after the position changed is ignored', async (t) => {
    const answer = deferred<PopeyeMove[]>();
    const calls = resolver(t, () => answer.promise);
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    const cancelled = calls.cancel;
    hook.rerender({ ...START, fen: AFTER_E4_FEN, board: afterE4 });
    assert.equal(calls.cancel, cancelled + 2);
    assert.equal(hook.current.pending, false);
    answer.resolve([E4]);
    await actAsync(() => running);
    assert.deepEqual(commits, []);
    assert.deepEqual(hook.current.choices, []);
    hook.unmount();
  });

  test('a newer move supersedes an older one that is still pending', async (t) => {
    const first = deferred<PopeyeMove[]>();
    const second = deferred<PopeyeMove[]>();
    const answers = [first, second];
    resolver(t, () => answers.shift()!.promise);
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, []);
    let one: Promise<void> = Promise.resolve();
    let two: Promise<void> = Promise.resolve();
    actSync(() => {
      one = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    actSync(() => {
      two = hook.current.move(6, 3, 4, 3);
    });
    await settle();
    second.resolve([D4]);
    await actAsync(() => two);
    first.resolve([E4]);
    await actAsync(() => one);
    assert.deepEqual(commits, [[D4, serializePosition(afterD4, d4Context)]]);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('cancel clears the choices and stops the solver', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4, D4]));
    const hook = mount([], []);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(hook.current.choices, [E4, D4]);
    const before = calls.cancel;
    actSync(() => hook.current.cancel());
    assert.deepEqual(hook.current.choices, []);
    assert.equal(calls.cancel, before + 1);
    hook.unmount();
  });

  test('unmounting cancels a pending solver request', async (t) => {
    const answer = deferred<PopeyeMove[]>();
    const calls = resolver(t, () => answer.promise);
    const hook = mount([], []);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    const before = calls.cancel;
    hook.unmount();
    assert.equal(calls.cancel, before + 1);
    answer.resolve([E4]);
    await running;
  });

  test('solver errors are reported; aborts are silent', async (t) => {
    const failures: unknown[] = [
      new Error('Popeye failed'),
      'text',
      new DOMException('Position changed', 'AbortError')
    ];
    resolver(t, () => Promise.reject(failures.shift()));
    const notes: Array<[string, string]> = [];
    const hook = mount([], notes);
    for (let attempt = 0; attempt < 3; attempt++)
      await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.deepEqual(notes, [
      ['Popeye failed', 'error'],
      ['Popeye could not check this move.', 'error']
    ]);
    assert.equal(hook.current.pending, false);
    hook.unmount();
  });

  test('an error from a superseded request is not reported', async (t) => {
    let fail: (error: Error) => void = () => {};
    const answer = new Promise<PopeyeMove[]>((_, reject) => {
      fail = reject;
    });
    resolver(t, () => answer);
    const notes: Array<[string, string]> = [];
    const hook = mount([], notes);
    let running: Promise<void> = Promise.resolve();
    actSync(() => {
      running = hook.current.move(6, 4, 4, 4);
    });
    await settle();
    hook.rerender({ ...START, fen: AFTER_E4_FEN, board: afterE4 });
    fail(new Error('late failure'));
    await actAsync(() => running);
    assert.deepEqual(notes, []);
    hook.unmount();
  });

  test('the committed move is remembered for the new position only', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const given = { from: 1, to: 2 };
    const hook = mount([], [], { ...START, previousMove: given });
    assert.deepEqual(hook.current.previousMove, given);
    await actAsync(() => hook.current.move(6, 4, 4, 4));
    assert.equal(calls.resolve[0]?.[4], given);
    const nextFen = serializePosition(afterE4, e4Context);
    hook.rerender({
      active: true,
      turnOpen: true,
      fen: nextFen,
      board: afterE4,
      previousMove: given
    });
    assert.deepEqual(hook.current.previousMove, E4.intent);
    hook.rerender({
      active: true,
      turnOpen: true,
      fen: AFTER_D4_FEN,
      board: afterD4,
      previousMove: given
    });
    assert.deepEqual(hook.current.previousMove, given);
    hook.rerender({
      active: true,
      turnOpen: true,
      fen: nextFen,
      board: afterE4,
      previousMove: given
    });
    assert.deepEqual(hook.current.previousMove, given);
    hook.unmount();
  });

  test('the side that is not on move is not asked about', async (t) => {
    const calls = resolver(t, () => Promise.resolve([E4]));
    const commits: Array<[PopeyeMove, string]> = [];
    const hook = mount(commits, [], { ...START, turnOpen: false });
    let illegal = 0;
    await actAsync(() => hook.current.move(1, 4, 3, 4, () => illegal++));
    await actAsync(() => hook.current.move(1, 4, 3, 4));
    assert.deepEqual(
      [calls.resolve.length, commits.length, illegal],
      [0, 0, 1]
    );
    assert.equal(hook.current.pending, false);
    await actAsync(() => hook.current.move(6, 4, 4, 4, () => illegal++));
    assert.deepEqual(
      [calls.resolve.length, commits.length, illegal],
      [1, 1, 1]
    );
    hook.unmount();
  });

  test('a move Popeye rejects or cannot check is handed back', async (t) => {
    let answer = () => Promise.resolve<PopeyeMove[]>([]);
    resolver(t, () => answer());
    const notes: Array<[string, string]> = [];
    const hook = mount([], notes);
    let illegal = 0;
    await actAsync(() => hook.current.move(6, 4, 4, 4, () => illegal++));
    assert.equal(illegal, 1);
    answer = () => Promise.reject(new Error('no'));
    await actAsync(() => hook.current.move(6, 4, 4, 4, () => illegal++));
    assert.deepEqual([illegal, notes], [2, []]);
    answer = () => Promise.reject(new DOMException('', 'AbortError'));
    await actAsync(() => hook.current.move(6, 4, 4, 4, () => illegal++));
    assert.equal(illegal, 2);
    hook.unmount();
  });

  test('nothing is pending on the first render', () => {
    const pending: boolean[] = [];
    const hook = renderHook(() => {
      const moves = usePopeyeMoves({
        ...START,
        solverFen: START.fen,
        onCommit: () => {}
      });
      pending.push(moves.pending);
    });
    assert.equal(pending[0], false);
    hook.unmount();
  });
});
