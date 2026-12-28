import { isLightSquare } from 'problemist';
import type { CaptionLayout } from 'problemist/popeye';

import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import { ensurePieceResolution } from '@/lib/pieces/pieceResolution';
import type { ChessBoard } from '@/lib/types';
import {
  drawBoardPiece,
  isHatchedSquare
} from '@/modules/appearance/boardPattern';
import {
  type BoardOrigin,
  displayedSquare,
  type SquareFill
} from '@/modules/export/drawSquares';

const TIME_SLICE_MS = 8;

type PieceImages = Record<string, HTMLImageElement>;

export async function resolvePieces(
  keys: Set<string>,
  pieceImages: PieceImages,
  targetPx: number
): Promise<PieceImages> {
  const resolved: PieceImages = {};
  await Promise.all(
    [...keys].map(async (key) => {
      const image = pieceImages[key];
      if (image) resolved[key] = await ensurePieceResolution(image, targetPx);
    })
  );
  return resolved;
}

export function createYielder() {
  let last = performance.now();
  return async () => {
    if (performance.now() - last < TIME_SLICE_MS) return;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    last = performance.now();
  };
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
  for (const [row, rank] of board.entries()) {
    for (const [col, cell] of rank.entries()) {
      const key = getPieceKey(cell);
      if (!key) continue;
      const img = images.resolved[key] ?? images.original[key];
      if (!img?.complete || !img.naturalWidth) continue;
      const square = displayedSquare(row, col, origin, flipped);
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
