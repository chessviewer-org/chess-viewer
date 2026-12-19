import { boardOutlineWidth } from '@chessviewer-org/chess-viewer';

export const SVG_BOARD_PX = 800;
export const SVG_COORD_BORDER_RATIO = 0.05;
export const HATCH_ID = 'cv-hatch';
export const HALO_ID = 'cv-halo';

export function escapeXmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export interface BoardGeometry {
  boardPx: number;
  squarePx: number;
  borderPx: number;
  framePx: number;
  frameOffset: number;
  outline: number;
  totalWidth: number;
  boardCanvasHeight: number;
  boardX: number;
  boardY: number;
}

export function boardGeometry(
  withCoords: boolean,
  withFrame: boolean
): BoardGeometry {
  const boardPx = SVG_BOARD_PX;
  const borderPx = withCoords
    ? Math.round(Math.max(18, Math.min(800, boardPx * SVG_COORD_BORDER_RATIO)))
    : 0;
  const framePx = withFrame ? Math.max(2, Math.round(boardPx * 0.003)) * 2 : 0;
  const outline = boardOutlineWidth(boardPx);
  const frameOffset = withFrame ? framePx / 2 : 0;
  return {
    boardPx,
    squarePx: boardPx / 8,
    borderPx,
    framePx,
    frameOffset,
    outline,
    totalWidth: borderPx + boardPx + outline * 2 + framePx,
    boardCanvasHeight: boardPx + borderPx + outline * 2 + framePx,
    boardX: borderPx + outline + frameOffset,
    boardY: outline + frameOffset
  };
}

export const eachSquare = (visit: (row: number, col: number) => void) => {
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) visit(row, col);
};
