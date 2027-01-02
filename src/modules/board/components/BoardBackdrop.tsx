import { HATCH_DIVISIONS, hatchLineWidth } from 'problemist';
import { memo, useId } from 'react';

import { DARK_SQUARES_PATH } from '@/lib/chess/darkSquares';
import styles from '@/modules/board/styles/board.module.scss';

const STEP = 1 / HATCH_DIVISIONS;
const DIAGONALS = Array.from({ length: 16 * HATCH_DIVISIONS + 1 }, (_, n) => {
  const sum = n * STEP;
  return `M${sum},0L0,${sum}`;
}).join('');

interface BoardBackdropProps {
  light: string;
  dark: string;
  hatched: boolean;
  crispSquares?: boolean;
}

export const BoardBackdrop = memo(function BoardBackdrop({
  light,
  dark,
  hatched,
  crispSquares = false
}: BoardBackdropProps) {
  const clipId = useId();
  return (
    <svg
      className={styles.backdrop}
      viewBox="0 0 8 8"
      preserveAspectRatio="none"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
    >
      <rect width="8" height="8" fill={light} />
      {hatched ? (
        <>
          <clipPath id={clipId}>
            <path d={DARK_SQUARES_PATH} />
          </clipPath>
          <path
            d={DIAGONALS}
            clipPath={`url(#${clipId})`}
            stroke={dark}
            strokeWidth={hatchLineWidth(1)}
            fill="none"
          />
        </>
      ) : (
        <path
          d={DARK_SQUARES_PATH}
          fill={dark}
          shapeRendering={crispSquares ? 'crispEdges' : undefined}
        />
      )}
    </svg>
  );
});
