import { memo, useCallback, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';
import styles from '@/modules/analysis/styles/analysis.module.scss';

import { useMovePreview } from './hooks/useMovePreview';
import { solutionSequence } from './lines';
import { MiniBoard } from './MiniBoard';
import { EmptySolutionRow, SolutionRow } from './SolutionRow';

interface Props {
  active: boolean;
  variant: 'principal' | 'solutions';
  label: string;
  solutions: SolutionLine[];
  limit: number;
  first?: number;
  emptyText: string;
  onPlay: (moves: readonly PreviewMove[], selectedIndex: number) => void;
  pieceStyle: string;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
}

export const SolutionRows = memo(function SolutionRows({
  active,
  variant,
  label,
  solutions,
  limit,
  first = 0,
  emptyText,
  onPlay,
  pieceStyle,
  lightSquare,
  darkSquare,
  flipped
}: Props) {
  const previewId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [wrapped, setWrapped] = useState<Record<number, boolean>>({});
  const visible = useMemo(
    () => solutions.slice(first, first + limit),
    [solutions, first, limit]
  );
  const { hoveredMove, placement, show, hide } = useMovePreview(
    active,
    visible,
    containerRef
  );

  const select = useCallback(
    (move: PreviewMove) => {
      hide();
      for (const solution of solutions) {
        const line = [
          solution.moves,
          ...solution.variations.map((variation) => variation.moves)
        ].find((moves) => moves.includes(move));
        if (!line) continue;
        const sequence = solutionSequence(solution, line);
        onPlay(sequence, sequence.indexOf(move));
        return;
      }
    },
    [onPlay, hide, solutions]
  );

  const line = {
    hovered: hoveredMove ?? null,
    previewId,
    show,
    hideFocus: hide,
    select
  };

  return (
    <>
      <div ref={containerRef} className={styles.solutions} aria-label={label}>
        {Array.from({ length: limit }, (_, row) => {
          const index = first + row;
          const solution =
            variant === 'principal'
              ? solutions.find((s) => s.id === index + 1)
              : solutions[index];
          if (!solution)
            return (
              <EmptySolutionRow
                key={index}
                index={index}
                text={index === 0 && solutions.length === 0 ? emptyText : null}
              />
            );
          const twin =
            solution.twin !== solutions[index - 1]?.twin
              ? solution.twin
              : undefined;
          return (
            <SolutionRow
              key={index}
              index={index}
              solution={solution}
              twin={twin}
              wrappable={variant === 'principal'}
              expanded={!!wrapped[index]}
              onToggleWrap={() =>
                setWrapped((current) => ({
                  ...current,
                  [index]: !current[index]
                }))
              }
              line={line}
            />
          );
        })}
      </div>
      {active &&
        placement &&
        hoveredMove &&
        createPortal(
          <div
            id={previewId}
            role="tooltip"
            className={styles.preview}
            style={{
              left: placement.left,
              top: placement.top,
              width: placement.size
            }}
          >
            <MiniBoard
              move={hoveredMove}
              pieceStyle={pieceStyle}
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              flipped={flipped}
            />
          </div>,
          document.body
        )}
    </>
  );
});
