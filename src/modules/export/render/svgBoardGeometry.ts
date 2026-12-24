import { boardOutlineWidth, getCoordinateParams } from 'problemist';

export const SVG_BOARD_PX = 800;
const FRAME_PX = 2;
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
  const borderPx = withCoords ? getCoordinateParams(boardPx).borderSize : 0;
  const frameOffset = withFrame ? FRAME_PX : 0;
  const framePx = frameOffset * 2;
  const outline = boardOutlineWidth(boardPx);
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
