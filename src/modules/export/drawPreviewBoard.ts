import { isLightSquare, type SquarePattern } from 'problemist';

import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import type { ChessBoard } from '@/lib/types';
import {
  drawBoardPiece,
  isHatchedSquare
} from '@/modules/appearance/boardPattern';
import type { BoardMarks } from '@/modules/board/boardMarks';
import { displayedSquare, drawSquares } from '@/modules/export/drawSquares';
import { drawMarks } from '@/modules/export/render/drawMarks';

interface PreviewDrawOptions {
  board: ChessBoard;
  boardPx: number;
  dpr: number;
  light: string;
  dark: string;
  pattern: SquarePattern;
  flipped: boolean;
  pieceImages: Record<string, HTMLImageElement>;
  marks?: BoardMarks | undefined;
}

export function drawPreviewBoard(
  ctx: CanvasRenderingContext2D,
  {
    board,
    boardPx,
    dpr,
    light,
    dark,
    pattern,
    flipped,
    pieceImages,
    marks
  }: PreviewDrawOptions
) {
  const sq = boardPx / 8;
  const snap = (v: number) => Math.round(v * dpr) / dpr;
  const fill = { light, dark, pattern };
  const origin = { x: 0, y: 0, squarePx: sq };

  drawSquares(ctx, origin, fill, flipped);
  board.forEach((rank, row) =>
    rank.forEach((cell, col) => {
      const key = getPieceKey(cell);
      const image = key ? pieceImages[key] : null;
      if (!image?.complete || !image.naturalWidth) return;
      const square = displayedSquare(row, col, origin, flipped);
      const size = snap(sq - snap(sq * 0.04) * 2);
      drawBoardPiece(
        ctx,
        image,
        snap(square.centerX - size / 2),
        snap(square.centerY - size / 2),
        size,
        isHatchedSquare(isLightSquare(row, col), fill)
          ? { color: light, square }
          : null
      );
    })
  );
  if (marks) drawMarks(ctx, origin, marks, flipped);
}
