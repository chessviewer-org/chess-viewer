import {
  arrowOutline,
  type BoardMarks,
  RING_RADIUS,
  RING_WIDTH,
  sameSquare,
  squareCentre
} from '@/modules/board/boardMarks';
import {
  type BoardOrigin,
  displayedSquare
} from '@/modules/export/drawSquares';

import { BRUSH_COLORS, HIGHLIGHT_OPACITY, SHAPE_OPACITY } from './markStyle';

export function drawMarks(
  ctx: CanvasRenderingContext2D,
  origin: BoardOrigin,
  { shapes, highlights }: BoardMarks,
  flipped: boolean
) {
  const { x, y, squarePx } = origin;
  ctx.save();
  ctx.globalAlpha = HIGHLIGHT_OPACITY;
  for (const { square, brush } of highlights) {
    const area = displayedSquare(square[0], square[1], origin, flipped);
    ctx.fillStyle = BRUSH_COLORS[brush];
    ctx.fillRect(area.x, area.y, area.width, area.height);
  }
  ctx.globalAlpha = SHAPE_OPACITY;
  for (const { from, to, brush } of shapes) {
    ctx.beginPath();
    if (sameSquare(from, to)) {
      const [col, row] = squareCentre(from, flipped);
      ctx.arc(
        x + col * squarePx,
        y + row * squarePx,
        RING_RADIUS * squarePx,
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = BRUSH_COLORS[brush];
      ctx.lineWidth = RING_WIDTH * squarePx;
      ctx.stroke();
      continue;
    }
    for (const [col, row] of arrowOutline(from, to, flipped))
      ctx.lineTo(x + col * squarePx, y + row * squarePx);
    ctx.closePath();
    ctx.fillStyle = BRUSH_COLORS[brush];
    ctx.fill();
  }
  ctx.restore();
}
