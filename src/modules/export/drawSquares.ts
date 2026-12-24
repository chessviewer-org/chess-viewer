import {
  getDisplayCoordinates,
  getSquareBounds,
  isLightSquare,
  type SquarePattern
} from 'problemist';

import { fillBoardSquare } from '@/modules/appearance/boardPattern';

export const SQUARES = Array.from(
  { length: 64 },
  (_, index) => [index >> 3, index & 7] as const
);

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

export function displayedSquare(
  row: number,
  col: number,
  { x, y, squarePx }: BoardOrigin,
  flipped: boolean
) {
  const [shownRow, shownCol] = getDisplayCoordinates(row, col, flipped);
  return getSquareBounds(shownRow, shownCol, squarePx, x, y);
}

export function drawSquares(
  ctx: CanvasRenderingContext2D,
  origin: BoardOrigin,
  fill: SquareFill,
  flipped: boolean
) {
  for (const [row, col] of SQUARES) {
    const { x, y, width, height } = displayedSquare(row, col, origin, flipped);
    fillBoardSquare(ctx, x, y, width, height, isLightSquare(row, col), fill);
  }
}
