import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createEmptyBoard, getSquareBounds } from 'problemist';

import { calculatePositionSurfaceSize } from '@/lib/popeye/compositionCaption';
import { prepareArtwork } from '@/modules/export/render/boardArtwork';
import { drawPieces } from '@/modules/export/render/canvasBoardLayers';
import { createUltraQualityCanvas } from '@/modules/export/render/canvasRenderer';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

import { readyImage, renderConfig, TestImage } from './exportFixtures';

type Step = [string, ...unknown[]];

function recordingCanvas() {
  const steps: Step[] = [];
  const state: Record<string, unknown> = {
    fillStyle: '',
    getTransform: () => ({ a: 1, d: 1 }),
    measureText: () => ({ width: 1 })
  };
  const context = new Proxy(state, {
    get(target, key) {
      const name = String(key);
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        steps.push([
          name === 'fillRect' ? String(target['fillStyle']) : name,
          ...args
        ]);
      };
    }
  });
  const canvas = {
    width: 0,
    height: 0,
    options: null as unknown,
    getContext(_type: string, options: unknown) {
      canvas.options = options;
      return context;
    }
  };
  stubGlobal('document', { createElement: () => canvas });
  return {
    canvas,
    steps,
    context: context as unknown as CanvasRenderingContext2D
  };
}

const wP = readyImage('https://pieces.test/wP.svg').element;
const config = {
  ...renderConfig({ wP }),
  lightSquare: 'light',
  darkSquare: 'dark'
};

describe('drawing the exported image', () => {
  afterEach(restoreStubs);

  test('clears, outlines, fills 64 squares and then draws the pieces', async () => {
    const { canvas, steps } = recordingCanvas();
    await createUltraQualityCanvas(config);
    const { boardPixels, outline, canvasWidth } = calculatePositionSurfaceSize(
      2,
      false,
      1,
      false,
      ''
    );
    const at = (row: number, col: number) => {
      const { x, y, width, height } = getSquareBounds(
        row,
        col,
        boardPixels / 8,
        outline,
        outline
      );
      return [x, y, width, height] as const;
    };
    const squares = Array.from({ length: 64 }, (_, index): Step => {
      const [row, col] = [Math.floor(index / 8), index % 8];
      return [(row + col) % 2 ? 'dark' : 'light', ...at(row, col)];
    });
    const pawn = (col: number): Step => {
      const [x, y, width, height] = at(6, col);
      const size = Math.min(width, height);
      return [
        'drawImage',
        wP,
        x + (width - size) / 2,
        y + (height - size) / 2,
        size,
        size
      ];
    };
    assert.deepEqual(steps, [
      ['clearRect', 0, 0, canvasWidth, canvasWidth],
      ['#000', 0, 0, canvasWidth, canvasWidth],
      ...squares,
      pawn(0),
      pawn(1)
    ]);
    assert.deepEqual(
      [canvas.width, canvas.height, canvas.options],
      [
        canvasWidth,
        canvasWidth,
        { alpha: true, desynchronized: false, willReadFrequently: false }
      ]
    );
  });

  test('a JPEG gets a white background and a frame on all four sides', async () => {
    const { canvas, steps } = recordingCanvas();
    await createUltraQualityCanvas({
      ...config,
      format: 'jpeg',
      showThinFrame: true,
      showCoords: true
    });
    const surface = calculatePositionSurfaceSize(2, true, 1, true, '');
    const { canvasWidth: size, frameThickness: frame } = surface;
    const { outline, borderSize, boardPixels } = surface;
    assert.deepEqual(steps.slice(0, 6), [
      ['#fff', 0, 0, size, size],
      ['#333', 0, 0, size, frame],
      ['#333', 0, size - frame, size, frame],
      ['#333', 0, 0, frame, size],
      ['#333', size - frame, 0, frame, size],
      [
        '#000',
        borderSize + frame,
        frame,
        boardPixels + outline * 2,
        boardPixels + outline * 2
      ]
    ]);
    assert.deepEqual(steps[6]!.slice(0, 3), [
      'light',
      borderSize + frame + outline,
      frame + outline
    ]);
    assert.equal(steps.filter(([name]) => name === 'fillText').length, 16);
    assert.deepEqual(canvas.options, {
      alpha: false,
      desynchronized: false,
      willReadFrequently: false
    });
  });

  test('coordinates and the caption stand around the board', async () => {
    const { canvas, steps, context } = recordingCanvas();
    const fen =
      'BeginProblem\nAuthor A. Name\nStipulation #2\nPieces White Pa2\nEndProblem';
    await createUltraQualityCanvas({ ...config, fen, showCoords: true });
    const surface = calculatePositionSurfaceSize(2, true, 1, false, fen);
    const { borderSize, outline, boardPixels, caption } = surface;
    const texts = steps.filter(([name]) => name === 'fillText');
    const coordinates = texts.slice(0, 16);
    const boardX = borderSize + outline;
    const boardEnd = outline * 2 + boardPixels;
    for (const [, label, x, y] of coordinates) {
      const isFile = /[a-h]/.test(String(label));
      const [band, along] = isFile ? [y, x] : [x, y];
      const start = isFile ? boardEnd : 0;
      assert.ok(Number(band) > start && Number(band) < start + borderSize);
      const from = isFile ? boardX : outline;
      assert.ok(Number(along) > from && Number(along) < from + boardPixels);
    }
    assert.deepEqual(
      texts.slice(16),
      caption.lines.map((line, index) => [
        'fillText',
        line,
        boardX,
        surface.boardCanvasHeight + caption.padding + index * caption.lineHeight
      ])
    );
    assert.equal(caption.lines.length, 2);
    assert.equal(canvas.height, surface.canvasHeight);
    assert.deepEqual(
      [context.imageSmoothingEnabled, context.imageSmoothingQuality],
      [true, 'high']
    );
  });

  test('a piece is centred when rounding makes its square uneven', async () => {
    const { steps, context } = recordingCanvas();
    const board = createEmptyBoard();
    board[0]![1] = 'P';
    board[1]![0] = 'P';
    const origin = { x: 0, y: 0, squarePx: 2.4 };
    assert.deepEqual(
      [getSquareBounds(0, 1, 2.4), getSquareBounds(1, 0, 2.4)].map(
        ({ x, y, width, height }) => [x, y, width, height]
      ),
      [
        [2, 0, 3, 2],
        [0, 2, 2, 3]
      ]
    );
    await drawPieces(
      context,
      origin,
      board,
      { resolved: {}, original: { wP } },
      { light: 'light', dark: 'dark', pattern: 'solid' },
      false,
      async () => {}
    );
    assert.deepEqual(steps, [
      ['drawImage', wP, 2.5, 0, 2, 2],
      ['drawImage', wP, 0, 2.5, 2, 2]
    ]);
  });

  test('artwork that never loads is given up after ten seconds', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const board = createEmptyBoard();
    board[0]![0] = 'P';
    const pending = new TestImage();
    pending.src = 'https://pieces.test/slow.svg';
    let failed = false;
    const prepared = prepareArtwork(board, new Set(['wP']), {
      wP: pending.element
    }).catch(() => {
      failed = true;
    });
    t.mock.timers.tick(9_999);
    for (let turn = 0; turn < 10; turn++) await Promise.resolve();
    assert.equal(failed, false);
    t.mock.timers.tick(1);
    await prepared;
    assert.equal(failed, true);
  });
});
