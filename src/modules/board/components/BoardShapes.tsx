import { memo } from 'react';

import type { BoardArrow, Square } from '@/lib/engines/core/arrows';
import {
  arrowGeometry,
  type Brush,
  DRAWN_WIDTH,
  type Highlight,
  RING_RADIUS,
  RING_WIDTH,
  sameSquare,
  type Shape,
  squareCentre
} from '@/modules/board/boardMarks';
import styles from '@/modules/board/styles/board.module.scss';

const BEST_WIDTH = 0.17;
const ALTERNATIVE_WIDTH = 0.12;

const BRUSH_CLASS: Record<Brush, string> = {
  green: styles.green,
  red: styles.red,
  blue: styles.blue,
  yellow: styles.yellow
};

interface BoardShapesProps {
  arrows: readonly BoardArrow[];
  shapes: readonly Shape[];
  highlights: readonly Highlight[];
  pending: Shape | null;
  flipped: boolean;
}

export const BoardShapes = memo(function BoardShapes({
  arrows,
  shapes,
  highlights,
  pending,
  flipped
}: BoardShapesProps) {
  if (
    arrows.length === 0 &&
    shapes.length === 0 &&
    highlights.length === 0 &&
    !pending
  )
    return null;
  const arrow = (
    from: Square,
    to: Square,
    width: number,
    className: string,
    key: string
  ) => {
    const { tail, base, head } = arrowGeometry(from, to, flipped);
    return (
      <g key={key} className={`${styles.arrow} ${className}`}>
        <line
          x1={tail[0]}
          y1={tail[1]}
          x2={base[0]}
          y2={base[1]}
          strokeWidth={width}
        />
        <polygon stroke="none" points={head.join(' ')} />
      </g>
    );
  };

  const drawn = (shape: Shape, className: string) => {
    const key = `${shape.from}-${shape.to}-${shape.brush}`;
    if (sameSquare(shape.from, shape.to)) {
      const [cx, cy] = squareCentre(shape.from, flipped);
      return (
        <circle
          key={key}
          cx={cx}
          cy={cy}
          r={RING_RADIUS}
          strokeWidth={RING_WIDTH}
          className={`${styles.ring} ${BRUSH_CLASS[shape.brush]} ${className}`}
        />
      );
    }
    return arrow(
      shape.from,
      shape.to,
      DRAWN_WIDTH,
      `${BRUSH_CLASS[shape.brush]} ${className}`,
      key
    );
  };

  return (
    <svg className={styles.shapes} viewBox="0 0 8 8" aria-hidden="true">
      {highlights.map(({ square: [row, col], brush }) => (
        <rect
          key={`${row}-${col}`}
          x={flipped ? 7 - col : col}
          y={flipped ? 7 - row : row}
          width={1}
          height={1}
          className={`${styles.highlight} ${BRUSH_CLASS[brush]}`}
        />
      ))}
      {arrows.map(({ from, to, rank, tone }) =>
        arrow(
          from,
          to,
          rank === 0 ? BEST_WIDTH : ALTERNATIVE_WIDTH,
          `${tone === 'threat' ? styles.threat : styles.hint} ${rank === 0 ? styles.best : styles.alternative}`,
          `${from}-${to}-${tone}`
        )
      )}
      {shapes.map((shape) => drawn(shape, styles.drawn))}
      {pending && drawn(pending, styles.pending)}
    </svg>
  );
});
