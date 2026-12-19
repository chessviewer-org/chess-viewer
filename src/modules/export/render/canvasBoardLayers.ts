import {
  getDisplayCoordinates,
  getSquareBounds,
  isLightSquare,
  type SquarePattern
} from '@chessviewer-org/chess-viewer';

import {
  assertBoardArtwork,
  ensurePieceResolution,
  getPieceKey,
  waitForPieceImage
} from '@/lib/pieces/pieceUtils';
import type { CaptionLayout } from '@/lib/popeye/compositionCaption';
import type { ChessBoard } from '@/lib/types';
import {
  drawBoardPiece,
  fillBoardSquare,
  isHatchedSquare
} from '@/modules/appearance/boardPattern';

type PieceImages = Record<string, HTMLImageElement>;

export function presentPieceKeys(board: ChessBoard): Set<string> {
  const keys = new Set<string>();
  for (const row of board)
    for (const cell of row) {
      const key = getPieceKey(cell);
      if (key) keys.add(key);
    }
  return keys;
}

export async function prepareArtwork(
  board: ChessBoard,
  keys: Set<string>,
  pieceImages: PieceImages
) {
  await Promise.all(
    [...keys].map((key) => {
      const image = pieceImages[key];
      return image ? waitForPieceImage(image, 10000) : Promise.resolve();
    })
  );
  assertBoardArtwork(board, pieceImages);
}

export async function resolvePieces(
  keys: Set<string>,
  pieceImages: PieceImages,
  targetPx: number
): Promise<PieceImages> {
  const resolved: PieceImages = {};
  await Promise.all(
    [...keys].map(async (key) => {
      resolved[key] = await ensurePieceResolution(pieceImages[key]!, targetPx);
    })
  );
  return resolved;
}

export function createYielder(sliceMs = 8) {
  let last = performance.now();
  return async () => {
    if (performance.now() - last < sliceMs) return;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    last = performance.now();
  };
}

export interface BoardOrigin {
  x: number;
  y: number;
  squarePx: number;
}

export interface SquareFill {
  light: string;
  dark: string;
  pattern: SquarePattern;
}

export function drawSquares(
  ctx: CanvasRenderingContext2D,
  { x: bX, y: bY, squarePx }: BoardOrigin,
  fill: SquareFill,
  flipped: boolean
) {
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      const [vR, vC] = getDisplayCoordinates(row, col, flipped);
      const { x, y, width, height } = getSquareBounds(vR, vC, squarePx, bX, bY);
      fillBoardSquare(ctx, x, y, width, height, isLightSquare(row, col), fill);
    }
}

export async function drawPieces(
  ctx: CanvasRenderingContext2D,
  origin: BoardOrigin,
  board: ChessBoard,
  images: { resolved: PieceImages; original: PieceImages },
  fill: SquareFill,
  flipped: boolean,
  yieldToMain: () => Promise<void>
) {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const key = getPieceKey(board[row]?.[col] ?? '');
      if (!key) continue;
      const img = images.resolved[key] ?? images.original[key];
      if (!img?.complete || img.naturalWidth <= 0) continue;
      const [vR, vC] = getDisplayCoordinates(row, col, flipped);
      const square = getSquareBounds(
        vR,
        vC,
        origin.squarePx,
        origin.x,
        origin.y
      );
      const size = Math.min(square.width, square.height);
      drawBoardPiece(
        ctx,
        img,
        square.x + (square.width - size) / 2,
        square.y + (square.height - size) / 2,
        size,
        isHatchedSquare(isLightSquare(row, col), fill)
          ? { color: fill.light, square }
          : null
      );
    }
    await yieldToMain();
  }
}

export function drawCaption(
  ctx: CanvasRenderingContext2D,
  caption: CaptionLayout,
  x: number,
  top: number
) {
  if (caption.lines.length === 0) return;
  ctx.font = `${caption.fontSize}px Arial, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, caption.fontSize / 7);
  caption.lines.forEach((line, index) => {
    const y = top + caption.padding + index * caption.lineHeight;
    ctx.strokeStyle = '#fff';
    ctx.strokeText(line, x, y);
    ctx.fillStyle = '#000';
    ctx.fillText(line, x, y);
  });
}
