import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  hatchLineWidth,
  hatchSegments,
  pieceHaloRadius,
  type SquarePattern
} from 'problemist';

import type { ChessBoard } from '@/lib/types';
import {
  drawBoardPiece,
  fillBoardSquare
} from '@/modules/appearance/boardPattern';
import { drawPreviewBoard } from '@/modules/export/drawPreviewBoard';

import { restoreStubs, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

type Call = unknown[];

const BOARD_PX = 80;

function recorder() {
  const canvas = document.createElement('canvas');
  const { calls } = canvas as unknown as { calls: Call[] };
  const ctx = canvas.getContext('2d')!;
  const fills: Array<[unknown, ...unknown[]]> = [];
  ctx.fillRect = (...rect: number[]) => {
    fills.push([ctx.fillStyle, ...rect]);
  };
  const named = (name: string) => calls.filter(([call]) => call === name);
  return { ctx, calls, fills, named };
}

const image = (complete = true, naturalWidth = 45) =>
  Object.assign(new Image(), { complete, naturalWidth });

const boardWith = (cells: Array<[number, number, string]>): ChessBoard => {
  const board: ChessBoard = Array.from({ length: 8 }, () =>
    Array<string>(8).fill('')
  );
  for (const [row, col, piece] of cells) board[row]![col] = piece;
  return board;
};

const options = (
  board: ChessBoard,
  pieceImages: Record<string, HTMLImageElement>,
  extra: { flipped?: boolean; pattern?: SquarePattern } = {}
) => ({
  board,
  boardPx: BOARD_PX,
  dpr: 1,
  light: 'light',
  dark: 'dark',
  pattern: 'solid' as SquarePattern,
  flipped: false,
  pieceImages,
  ...extra
});

describe('export preview board', () => {
  test('fills 64 alternating squares with a light top-left corner', () => {
    const { ctx, fills } = recorder();
    drawPreviewBoard(ctx, options(boardWith([]), {}));
    assert.equal(fills.length, 64);
    assert.deepEqual(fills.slice(0, 2), [
      ['light', 0, 0, 10, 10],
      ['dark', 10, 0, 10, 10]
    ]);
    assert.deepEqual(fills.at(-1), ['light', 70, 70, 10, 10]);
    assert.equal(fills.filter(([color]) => color === 'dark').length, 32);
  });

  test('draws ready pieces on their squares and turns with the board', () => {
    const wK = image();
    const board = boardWith([
      [0, 0, 'K'],
      [0, 1, 'q'],
      [0, 2, 'R'],
      [0, 3, 'B']
    ]);
    const pieces = { wK, bQ: image(false), wR: image(true, 0) };
    const upright = recorder();
    drawPreviewBoard(upright.ctx, options(board, pieces));
    assert.deepEqual(upright.named('drawImage'), [
      ['drawImage', wK, 0, 0, 10, 10]
    ]);
    const turned = recorder();
    drawPreviewBoard(turned.ctx, options(board, pieces, { flipped: true }));
    assert.deepEqual(turned.named('drawImage'), [
      ['drawImage', wK, 70, 70, 10, 10]
    ]);
  });

  test('pieces keep a small margin on whole device pixels', () => {
    const wK = image();
    const board = boardWith([[1, 2, 'K']]);
    const { ctx, named } = recorder();
    drawPreviewBoard(ctx, {
      ...options(board, { wK }),
      boardPx: 800,
      dpr: 2
    });
    drawPreviewBoard(ctx, {
      ...options(board, { wK }),
      boardPx: 330,
      dpr: 2
    });
    assert.deepEqual(named('drawImage'), [
      ['drawImage', wK, 204, 104, 92, 92],
      ['drawImage', wK, 85, 43, 38.5, 38.5]
    ]);
  });

  test('hatches only the dark squares and rings pieces standing on them', () => {
    const wK = image();
    const board = boardWith([
      [0, 0, 'K'],
      [0, 1, 'K']
    ]);
    const { ctx, fills, named } = recorder();
    drawPreviewBoard(ctx, options(board, { wK }, { pattern: 'hatched' }));
    assert.deepEqual(
      new Set(fills.map(([color]) => color)),
      new Set(['light'])
    );
    assert.equal(named('stroke').length, 32);
    assert.equal(named('moveTo').length, 32 * hatchSegments(10).length);
    assert.equal(ctx.lineWidth, hatchLineWidth(10));
    assert.equal(named('drawImage').length, 2 + 32);
    assert.equal(named('save').length, named('restore').length);
  });
});

describe('piece halo', () => {
  test('stamps two rings inside the square before the piece itself', () => {
    const { ctx, named } = recorder();
    const piece = image();
    const square = { x: 20, y: 30, width: 40, height: 40 };
    drawBoardPiece(ctx, piece, 22, 32, 36, { color: 'light', square });
    const draws = named('drawImage');
    const radius = pieceHaloRadius(40);
    assert.equal(draws.length, 33);
    assert.deepEqual(draws.at(-1), ['drawImage', piece, 22, 32, 36, 36]);
    assert.deepEqual(draws[0]!.slice(2), [22 + radius, 32, 36, 36]);
    assert.deepEqual(draws[16]!.slice(2), [22 + radius / 2, 32, 36, 36]);
    assert.deepEqual(draws[4]!.slice(3), [32 + radius, 36, 36]);
    assert.deepEqual(named('rect'), [['rect', 20, 30, 40, 40]]);
    const shape = draws[0]![1] as HTMLCanvasElement;
    assert.deepEqual([shape.width, shape.height], [0, 0]);
  });

  test('the ring is the shape of the piece filled with its colour at screen resolution', () => {
    const canvases: HTMLCanvasElement[] = [];
    const create = document.createElement.bind(document);
    stubProperty(document, 'createElement', (tag: string) => {
      const element = create(tag);
      if (tag === 'canvas') canvases.push(element as HTMLCanvasElement);
      return element;
    });
    const { ctx } = recorder();
    ctx.getTransform = () => ({ a: 2, d: -3 }) as DOMMatrix;
    const piece = image();
    const sizes: number[][] = [];
    const square = { x: 20, y: 30, width: 40, height: 40 };
    ctx.drawImage = (source: HTMLCanvasElement) =>
      sizes.push([source.width, source.height]);
    canvases.splice(0);
    drawBoardPiece(ctx, piece, 22, 32, 36.5, { color: 'light', square });
    assert.equal(canvases.length, 1);
    assert.deepEqual(sizes[0], [110, 110]);
    const shape = canvases[0]!;
    const drawn = shape.getContext('2d')!;
    const { calls } = shape as unknown as { calls: Call[] };
    assert.deepEqual(
      calls.filter(([name]) => name === 'drawImage' || name === 'fillRect'),
      [
        ['drawImage', piece, 0, 0, 110, 110],
        ['fillRect', 0, 0, 110, 110]
      ]
    );
    assert.equal(drawn.fillStyle, 'light');
    assert.equal(drawn.globalCompositeOperation, 'source-in');
    restoreStubs();
  });
});

describe('a hatched square', () => {
  test('draws its lines from its own corner and only inside itself', () => {
    const { ctx, calls } = recorder();
    const fill = { light: 'light', dark: 'dark', pattern: 'hatched' as const };
    fillBoardSquare(ctx, 100, 200, 40, 40, false, fill);
    assert.deepEqual(
      calls.filter(([name]) => name !== 'fillRect'),
      [
        ['save'],
        ['beginPath'],
        ['rect', 100, 200, 40, 40],
        ['clip'],
        ['beginPath'],
        ...hatchSegments(40).flatMap(([x1, y1, x2, y2]) => [
          ['moveTo', 100 + x1, 200 + y1],
          ['lineTo', 100 + x2, 200 + y2]
        ]),
        ['stroke'],
        ['restore']
      ]
    );
    assert.equal(ctx.strokeStyle, 'dark');
  });
});
