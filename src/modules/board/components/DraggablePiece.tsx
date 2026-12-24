import { memo, useMemo } from 'react';

import type { BoardCell } from '@/lib/types';
import { type ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { useDraggable } from '@/modules/board/hooks/useDragDrop';
import styles from '@/modules/board/styles/board.module.scss';

interface DraggablePieceProps {
  piece: BoardCell;
  pieceImage: HTMLImageElement | null;
  row?: number;
  col?: number;
  isFromPalette: boolean;
}

export const DraggablePiece = memo(function DraggablePiece({
  piece,
  pieceImage,
  row,
  col,
  isFromPalette
}: DraggablePieceProps) {
  const dragData = useMemo<ChessDragData>(
    () => ({
      piece,
      fromRow: row,
      fromCol: col,
      isFromPalette
    }),
    [piece, row, col, isFromPalette]
  );

  const { isDragging, onPointerDown, touchRef } = useDraggable({
    data: dragData,
    imageSrc: pieceImage?.src ?? null
  });

  if (!piece || !pieceImage) return null;

  return (
    <div
      ref={touchRef}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      className={styles.piece}
      style={{
        opacity: isDragging ? 0 : 1,
        visibility: isDragging ? 'hidden' : 'inherit',
        transition: isDragging
          ? 'none'
          : 'opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)'
      }}
      aria-hidden="true"
    >
      <img
        src={pieceImage.src}
        alt=""
        className={styles.pieceImage}
        draggable={false}
      />
    </div>
  );
});

DraggablePiece.displayName = 'DraggablePiece';
