import { memo, useMemo } from 'react';

import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import type { PreviewMove } from '@/engines/core/types';

import type { ShowPreview } from './hooks/useMovePreview';
import { moveTokens } from './lines';

export interface LineContext {
  hovered: PreviewMove | null;
  previewId: string;
  show: ShowPreview;
  hideFocus: () => void;
  select: (move: PreviewMove) => void;
}

interface Props extends LineContext {
  solutionId: number;
  variationId?: number;
  text: string;
  moves: PreviewMove[];
}

export const MoveLine = memo(function MoveLine({
  solutionId,
  variationId,
  text,
  moves,
  hovered,
  previewId,
  show,
  hideFocus,
  select
}: Props) {
  const parts = useMemo(() => moveTokens(text, moves), [text, moves]);
  return (
    <span className={styles.lineText} data-native={!!moves[0] && !moves[0].fen}>
      {parts.map((part) => {
        const move = part.move;
        if (!move) return <span key={part.key}>{part.text}</span>;
        const location = {
          solutionId,
          ...(variationId !== undefined ? { variationId } : {}),
          moveIndex: part.moveIndex!
        };
        return (
          <button
            key={part.key}
            type="button"
            className={styles.moveButton}
            aria-label={`Show ${part.text} on the board`}
            aria-describedby={hovered === move ? previewId : undefined}
            data-preview-move=""
            data-preview-active={hovered === move}
            onMouseEnter={(e) => show(location, e.currentTarget, 'pointer')}
            onFocus={(e) => show(location, e.currentTarget, 'focus')}
            onBlur={hideFocus}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              select(move);
            }}
          >
            {part.text}
          </button>
        );
      })}
    </span>
  );
});
