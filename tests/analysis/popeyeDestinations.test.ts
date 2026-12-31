import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';
import type { PopeyeMove } from 'problemist/popeye';

import { PopeyeMoveResolver } from '@/lib/engines/popeye/moves';
import { usePopeyeMoves } from '@/modules/analysis/hooks/usePopeyeMoves';

import { actAsync, renderHook } from '@tests/support/dom';
import { deferred, nextTask } from '@tests/support/globals';

import { snapshot } from './analysisFixtures';

const FEN =
  'BeginProblem\nCondition Circe\nPieces White Ka1\nPieces Black Kh8 Sb2\nPieces Neutral Rd4\nEndProblem';
const { board } = snapshot(FEN);

const move = (from: number, to: number, capture = -1): PopeyeMove => ({
  text: `${from}-${to}`,
  board,
  intent: { from, to, capture, via: -1, exchange: false }
});

const MOVES = {
  w: [move(56, 48), move(56, 49, 49), move(35, 3)],
  b: [move(7, 6), move(35, 32)]
};

interface Props {
  square: readonly [number, number] | null;
  turnOpen?: boolean;
}

function mount(t: TestContext, props: Props) {
  const asked: unknown[][] = [];
  const answers = t.mock.method(
    PopeyeMoveResolver.prototype,
    'legalMoves',
    (...args: unknown[]) => {
      asked.push(args);
      return Promise.resolve(MOVES[args[1] as 'w' | 'b']);
    }
  );
  const hook = renderHook(
    ({ square, turnOpen = true }: Props) =>
      usePopeyeMoves({
        active: true,
        turnOpen,
        fen: FEN,
        solverFen: 'solver',
        board,
        square,
        onCommit: () => {}
      }),
    props
  );
  t.after(() => hook.unmount());
  const squares = () =>
    hook.current.destinations?.map(
      ({ to: [row, col], capture }) => `${row}${col}${capture ? 'x' : ''}`
    ) ?? null;
  return { asked, answers, hook, squares };
}

const settle = () =>
  actAsync(async () => {
    await nextTask();
    await nextTask();
  });

describe('squares Popeye allows', () => {
  test('a selected piece shows its own moves and captures', async (t) => {
    const { asked, squares, hook } = mount(t, { square: [7, 0] });
    assert.equal(squares(), null);
    await settle();
    assert.deepEqual(squares(), ['60', '61x']);
    assert.deepEqual(asked, [['solver', 'w', undefined]]);
    hook.rerender({ square: [0, 7] });
    assert.equal(squares(), null);
    await settle();
    assert.deepEqual(squares(), ['06']);
    hook.rerender({ square: null });
    assert.equal(squares(), null);
  });

  test('a neutral piece shows the moves of both sides', async (t) => {
    const { squares } = mount(t, { square: [4, 3] });
    await settle();
    assert.deepEqual(squares(), ['03', '40']);
  });

  test('nothing is asked for an empty square or no square', async (t) => {
    const { asked, hook, squares } = mount(t, { square: null });
    await settle();
    hook.rerender({ square: [3, 3] });
    await settle();
    assert.deepEqual([asked.length, squares()], [0, null]);
  });

  test('a capture on a8 is a capture', async (t) => {
    const { answers, hook, squares } = mount(t, { square: null });
    answers.mock.mockImplementation(() => Promise.resolve([move(56, 0, 0)]));
    hook.rerender({ square: [7, 0] });
    await settle();
    assert.deepEqual(squares(), ['00x']);
  });

  test('a side that is not on move has no squares', async (t) => {
    const { asked, squares } = mount(t, { square: [0, 7], turnOpen: false });
    await settle();
    assert.deepEqual([asked.length, squares()], [0, []]);
  });

  test('a late answer never marks another piece', async (t) => {
    const { answers, hook, squares } = mount(t, { square: null });
    const first = deferred<PopeyeMove[]>();
    answers.mock.mockImplementationOnce(() => first.promise);
    hook.rerender({ square: [7, 0] });
    await settle();
    hook.rerender({ square: [0, 7] });
    await settle();
    assert.deepEqual(squares(), ['06']);
    first.resolve(MOVES.w);
    await settle();
    assert.deepEqual(squares(), ['06']);
  });

  test('a failed search leaves the site to its own rules', async (t) => {
    const { answers, squares, hook } = mount(t, { square: null });
    answers.mock.mockImplementation(() => Promise.reject(new Error('no')));
    hook.rerender({ square: [7, 0] });
    await settle();
    assert.equal(squares(), null);
  });
});
