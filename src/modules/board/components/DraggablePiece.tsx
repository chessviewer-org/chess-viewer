import { memo, useMemo } from 'react';

import { getPieceKey } from '@/lib/pieces/pieceUtils';
import type { BoardCell } from '@/lib/types';
import { type ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { useDraggable } from '@/modules/board/hooks/useDragDrop';
import styles from '@/modules/board/styles/board.module.scss';

interface DraggablePieceProps {
  piece: BoardCell;
  pieceImage: HTMLImageElement | null;
  row?: number;
  col?: number;
  isFromPalette?: boolean;
  size?: string;
  disabled?: boolean;
}

export const DraggablePiece = memo(function DraggablePiece({
  piece,
  pieceImage,
  row,
  col,
  isFromPalette = false,
  size = '85%',
  disabled = false
}: DraggablePieceProps) {
  const pieceKey = piece ? getPieceKey(piece) : null;

  const dragData = useMemo<ChessDragData>(
    () => ({
      piece,
      pieceKey,
      fromRow: row,
      fromCol: col,
      isFromPalette
    }),
    [piece, pieceKey, row, col, isFromPalette]
  );

  const { isDragging, onPointerDown, touchRef } = useDraggable({
    data: dragData,
    imageSrc: pieceImage?.src ?? null,
    disabled: disabled || !piece
  });

  if (!piece || !pieceImage) return null;

  return (
    <div
      ref={touchRef}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`${styles.piece} ${disabled ? styles.pieceDisabled : ''}`}
      style={{
        width: size,
        height: size,
        opacity: isDragging ? 0 : disabled ? 0.5 : 1,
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
