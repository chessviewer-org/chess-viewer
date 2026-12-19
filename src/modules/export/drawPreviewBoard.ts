import {
  getDisplayCoordinates,
  getSquareBounds,
  isLightSquare,
  type SquarePattern
} from '@chessviewer-org/chess-viewer';

import { getPieceKey } from '@/lib/pieces/pieceUtils';
import type { ChessBoard } from '@/lib/types';
import {
  drawBoardPiece,
  fillBoardSquare,
  isHatchedSquare
} from '@/modules/appearance/boardPattern';

interface PreviewDrawOptions {
  board: ChessBoard;
  boardPx: number;
  dpr: number;
  light: string;
  dark: string;
  pattern: SquarePattern;
  flipped: boolean;
  pieceImages: Record<string, HTMLImageElement>;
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
    pieceImages
  }: PreviewDrawOptions
) {
  const sq = boardPx / 8;
  const snap = (v: number) => Math.round(v * dpr) / dpr;
  const fill = { light, dark, pattern };
  const boundsOf = (row: number, col: number) => {
    const [dRow, dCol] = getDisplayCoordinates(row, col, flipped);
    return getSquareBounds(dRow, dCol, sq, 0, 0);
  };

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const b = boundsOf(row, col);
      fillBoardSquare(
        ctx,
        b.x,
        b.y,
        b.width,
        b.height,
        isLightSquare(row, col),
        fill
      );
    }
  }

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const pieceKey = getPieceKey(board[row]?.[col] ?? '');
      if (!pieceKey) continue;
      const img = pieceImages[pieceKey];
      if (!img?.complete || !img.naturalWidth) continue;
      const b = boundsOf(row, col);
      const pad = snap(sq * 0.04);
      const size = snap(sq - pad * 2);
      drawBoardPiece(
        ctx,
        img,
        snap(b.centerX - size / 2),
        snap(b.centerY - size / 2),
        size,
        isHatchedSquare(isLightSquare(row, col), fill)
          ? { color: light, square: b }
          : null
      );
    }
  }
}
