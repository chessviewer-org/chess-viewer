import {
  arrowOutline,
  type BoardMarks,
  RING_RADIUS,
  RING_WIDTH,
  sameSquare,
  squareCentre
} from '@/modules/board/boardMarks';

import { BRUSH_COLORS, HIGHLIGHT_OPACITY, SHAPE_OPACITY } from './markStyle';
import type { BoardGeometry } from './svgBoardGeometry';

const rounded = (value: number) => Number(value.toFixed(3));

export function marksSVG(
  { boardX, boardY, squarePx }: BoardGeometry,
  { shapes, highlights }: BoardMarks,
  flipped: boolean
): string[] {
  const place = ([col, row]: readonly [number, number]) =>
    [
      rounded(boardX + col * squarePx),
      rounded(boardY + row * squarePx)
    ] as const;
  return [
    ...highlights.map(({ square, brush }) => {
      const [col, row] = squareCentre(square, flipped);
      const [x, y] = place([col - 0.5, row - 0.5]);
      return `<rect x="${x}" y="${y}" width="${squarePx}" height="${squarePx}" fill="${BRUSH_COLORS[brush]}" opacity="${HIGHLIGHT_OPACITY}"/>`;
    }),
    ...shapes.map(({ from, to, brush }) => {
      const color = BRUSH_COLORS[brush];
      if (sameSquare(from, to)) {
        const [cx, cy] = place(squareCentre(from, flipped));
        return `<circle cx="${cx}" cy="${cy}" r="${rounded(RING_RADIUS * squarePx)}" fill="none" stroke="${color}" stroke-width="${rounded(RING_WIDTH * squarePx)}" opacity="${SHAPE_OPACITY}"/>`;
      }
      const points = arrowOutline(from, to, flipped).map((point) =>
        place(point).join(',')
      );
      return `<path d="M${points.join('L')}Z" fill="${color}" opacity="${SHAPE_OPACITY}"/>`;
    })
  ];
}
