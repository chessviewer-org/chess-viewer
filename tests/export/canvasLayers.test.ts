import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { ChessBoard } from '@/lib/types';
import { presentPieceKeys } from '@/modules/export/render/boardArtwork';
import {
  createYielder,
  drawCaption,
  drawPieces
} from '@/modules/export/render/canvasBoardLayers';

import '@tests/support/domEnvironment';

type Call = [string, ...unknown[]];

function recorder() {
  const calls: Call[] = [];
  const state: Record<string, unknown> = {
    getTransform: () => ({ a: 1, d: 1 })
  };
  const ctx = new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key as string];
      return (...args: unknown[]) => calls.push([String(key), ...args]);
    },
    set(target, key, value) {
      target[key as string] = value;
      return true;
    }
  });
  return { calls, ctx: ctx as unknown as CanvasRenderingContext2D };
}

const image = (complete: boolean, naturalWidth: number) =>
  ({ complete, naturalWidth }) as HTMLImageElement;

const emptyBoard = (): ChessBoard =>
  Array.from({ length: 8 }, () => Array<string>(8).fill(''));

const SOLID = { light: '#eee', dark: '#333', pattern: 'solid' as const };
const origin = { x: 10, y: 20, squarePx: 50 };

describe('canvas board layers', () => {
  test('piece keys are collected once per present piece', () => {
    const board = emptyBoard();
    board[0]![0] = 'K';
    board[0]![1] = 'K';
    board[7]![7] = 'q';
    assert.deepEqual([...presentPieceKeys(board)].sort(), ['bQ', 'wK']);
  });

  test('pieces use the resolved image, fall back to the original and skip unusable ones', async () => {
    const board = emptyBoard();
    board[0]![0] = 'K';
    board[0]![1] = 'Q';
    board[0]![2] = 'R';
    board[0]![3] = 'B';
    const resolved = image(true, 100);
    const original = image(true, 100);
    const { calls, ctx } = recorder();
    let yields = 0;
    await drawPieces(
      ctx,
      origin,
      board,
      {
        resolved: { wK: resolved, wR: image(false, 100) },
        original: { wK: image(true, 100), wQ: original, wB: image(true, 0) }
      },
      SOLID,
      false,
      async () => {
        yields += 1;
      }
    );
    assert.equal(yields, 8);
    assert.deepEqual(
      calls.filter(([name]) => name === 'drawImage'),
      [
        ['drawImage', resolved, 10, 20, 50, 50],
        ['drawImage', original, 60, 20, 50, 50]
      ]
    );
  });

  test('a flipped board draws the a8 piece in the bottom right square', async () => {
    const board = emptyBoard();
    board[0]![0] = 'n';
    const piece = image(true, 64);
    const { calls, ctx } = recorder();
    await drawPieces(
      ctx,
      origin,
      board,
      { resolved: {}, original: { bN: piece } },
      SOLID,
      true,
      async () => {}
    );
    assert.deepEqual(
      calls.filter(([name]) => name === 'drawImage'),
      [['drawImage', piece, 360, 370, 50, 50]]
    );
  });

  test('captions are outlined in white and filled in black line by line', () => {
    const { calls, ctx } = recorder();
    drawCaption(
      ctx,
      { lines: [], fontSize: 14, lineHeight: 20, padding: 5, height: 0 },
      0,
      0
    );
    assert.deepEqual(calls, []);
    drawCaption(
      ctx,
      {
        lines: ['#2', 'Author'],
        fontSize: 14,
        lineHeight: 20,
        padding: 5,
        height: 50
      },
      8,
      100
    );
    assert.deepEqual(calls, [
      ['strokeText', '#2', 8, 105],
      ['fillText', '#2', 8, 105],
      ['strokeText', 'Author', 8, 125],
      ['fillText', 'Author', 8, 125]
    ]);
    assert.equal(ctx.font, '14px Arial, sans-serif');
    assert.equal(ctx.lineWidth, 2);
  });

  test('the yielder hands control back only after its time slice', async (t) => {
    let now = 1000;
    t.mock.method(performance, 'now', () => now);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const flush = async () => {
      for (let step = 0; step < 5; step++) await Promise.resolve();
    };
    const settled = (promise: Promise<void>) => {
      const state = { done: false };
      void promise.then(() => {
        state.done = true;
      });
      return state;
    };
    const yieldToMain = createYielder();
    now = 1007;
    const early = settled(yieldToMain());
    await flush();
    assert.equal(early.done, true);
    now = 1008;
    const late = settled(yieldToMain());
    await flush();
    assert.equal(late.done, false);
    now = 1009;
    t.mock.timers.tick(0);
    await flush();
    assert.equal(late.done, true);
    now = 1016;
    const again = settled(yieldToMain());
    await flush();
    assert.equal(again.done, true);
  });
});
