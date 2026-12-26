import { indicesToSquare } from 'problemist';
import { cellName } from 'problemist/fairy';
import { memo } from 'react';

import { t, tKnown } from '@/lib/language/translate';
import type { BoardCell } from '@/lib/types';
import { useDroppable } from '@/modules/board/hooks/useDragDrop';
import styles from '@/modules/board/styles/board.module.scss';

import { DraggablePiece } from './DraggablePiece';

interface DroppableSquareProps {
  row: number;
  col: number;
  piece: BoardCell;
  halo: boolean;
  pieceImage: HTMLImageElement | null;
  isSelected: boolean;
  isCursor: boolean;
  isHeldSource: boolean;
  destination: 'move' | 'capture' | undefined;
}

export const DroppableSquare = memo(function DroppableSquare({
  row,
  col,
  piece,
  halo,
  pieceImage,
  isSelected,
  isCursor,
  isHeldSource,
  destination
}: DroppableSquareProps) {
  const squareName = indicesToSquare(row, col);
  const ariaLabel = piece
    ? `${tKnown(cellName(piece))}, ${squareName}`
    : t('{square}, empty', { square: squareName });

  const setNodeRef = useDroppable({
    id: `sq-${row}-${col}`,
    data: { row, col }
  });

  return (
    <div
      ref={setNodeRef}
      id={`sq-${row}-${col}`}
      role="gridcell"
      aria-label={ariaLabel}
      aria-selected={isSelected || isCursor}
      className={halo ? `${styles.square} ${styles.halo}` : styles.square}
      data-row={row}
      data-col={col}
    >
      {(isSelected || isCursor) && (
        <span
          aria-hidden="true"
          className={`${styles.mark} ${isSelected ? styles.selected : styles.cursor}`}
        />
      )}
      {destination && (
        <span
          aria-hidden="true"
          className={`${styles.mark} ${destination === 'capture' ? styles.capture : styles.destination}`}
        />
      )}
      {piece && pieceImage && (
        <div
          key={piece}
          className={styles.pieceSlot}
          style={{ opacity: isHeldSource ? 0.45 : 1 }}
        >
          <DraggablePiece
            piece={piece}
            pieceImage={pieceImage}
            row={row}
            col={col}
            isFromPalette={false}
          />
        </div>
      )}
    </div>
  );
});

DroppableSquare.displayName = 'DroppableSquare';
