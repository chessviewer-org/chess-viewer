import { type SquarePattern } from '@chessviewer-org/chess-viewer';

import { drawCoordinates } from '@/lib/chess/coordinateCalculations';
import { parseFEN } from '@/lib/chess/fenParser';
import { calculatePositionSurfaceSize } from '@/lib/popeye/compositionCaption';
import { readSquarePattern } from '@/modules/appearance/boardPattern';

import {
  createYielder,
  drawCaption,
  drawPieces,
  drawSquares,
  prepareArtwork,
  presentPieceKeys,
  resolvePieces
} from './canvasBoardLayers';

export interface RenderConfig {
  boardSize: number;
  showCoords: boolean;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  fen: string;
  pieceImages: Record<string, HTMLImageElement>;
  format?: 'png' | 'jpeg' | 'jpg';
  exportQuality?: number;
  showThinFrame?: boolean;
  squarePattern?: SquarePattern;
}

export async function createUltraQualityCanvas(
  config: RenderConfig
): Promise<HTMLCanvasElement> {
  const {
    boardSize: bSize,
    showCoords,
    lightSquare,
    darkSquare,
    flipped,
    fen,
    pieceImages,
    format = 'png',
    exportQuality = 1,
    showThinFrame = false,
    squarePattern = readSquarePattern()
  } = config;

  if (
    !bSize ||
    bSize < 1 ||
    !lightSquare ||
    !darkSquare ||
    !fen ||
    !pieceImages ||
    Object.keys(pieceImages).length === 0
  ) {
    throw new Error('Invalid render config');
  }

  const board = parseFEN(fen);
  const keys = presentPieceKeys(board);
  await prepareArtwork(board, keys, pieceImages);

  const {
    boardPixels: bPx,
    borderSize: border,
    outline,
    shouldShowFrame: hasFrame,
    frameThickness: frame,
    canvasWidth: cW,
    canvasHeight: cH,
    boardCanvasHeight,
    caption
  } = calculatePositionSurfaceSize(
    bSize,
    showCoords,
    exportQuality,
    showThinFrame,
    fen
  );

  const squarePx = bPx / 8;
  const resolved = await resolvePieces(keys, pieceImages, Math.ceil(squarePx));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, cW);
  canvas.height = Math.max(1, cH);
  const opaque = format !== 'png';

  try {
    const ctx = canvas.getContext('2d', {
      alpha: !opaque,
      desynchronized: false,
      willReadFrequently: false
    });
    if (!ctx) throw new Error('No canvas context');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const offset = hasFrame ? frame : 0;
    const origin = {
      x: border + offset + outline,
      y: offset + outline,
      squarePx
    };
    const yieldToMain = createYielder();

    if (opaque) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cW, cH);
    } else ctx.clearRect(0, 0, cW, cH);
    await yieldToMain();

    if (hasFrame) {
      ctx.fillStyle = '#333';
      ctx.fillRect(0, 0, cW, frame);
      ctx.fillRect(0, boardCanvasHeight - frame, cW, frame);
      ctx.fillRect(0, 0, frame, boardCanvasHeight);
      ctx.fillRect(cW - frame, 0, frame, boardCanvasHeight);
    }

    ctx.fillStyle = '#000';
    ctx.fillRect(
      origin.x - outline,
      origin.y - outline,
      bPx + outline * 2,
      bPx + outline * 2
    );
    await yieldToMain();

    const fill = {
      light: lightSquare,
      dark: darkSquare,
      pattern: squarePattern
    };
    drawSquares(ctx, origin, fill, flipped);
    await yieldToMain();

    await drawPieces(
      ctx,
      origin,
      board,
      { resolved, original: pieceImages },
      fill,
      flipped,
      yieldToMain
    );

    if (showCoords)
      drawCoordinates(ctx, {
        squareSize: squarePx,
        boardX: origin.x,
        boardY: origin.y,
        boardSize: bPx,
        rankBandX: offset,
        fileBandY: origin.y + bPx + outline,
        bandSize: border,
        flipped
      });
    drawCaption(ctx, caption, origin.x, boardCanvasHeight);
    await yieldToMain();
    return canvas;
  } catch (err) {
    canvas.width = canvas.height = 0;
    throw err;
  }
}
