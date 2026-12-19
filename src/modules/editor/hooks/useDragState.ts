import { useCallback } from 'react';

import type { BoardCell } from '@/lib/types';
import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { DragProvider } from '@/modules/editor/components/DragProvider';

interface UseDragStateParams {
  handlePieceDrop: (
    piece: BoardCell,
    fromRow: number | undefined,
    fromCol: number | undefined,
    toRow: number,
    toCol: number,
    isFromPalette: boolean
  ) => void;
}

export function useDragState({ handlePieceDrop }: UseDragStateParams) {
  const onDragEnd = useCallback(
    (
      dragData: ChessDragData,
      targetId: string | null,
      targetData: Record<string, unknown> | null
    ) => {
      if (!targetId) return;

      if (
        typeof targetData?.['row'] === 'number' &&
        typeof targetData['col'] === 'number'
      ) {
        handlePieceDrop(
          dragData.piece,
          dragData.fromRow,
          dragData.fromCol,
          targetData['row'],
          targetData['col'],
          dragData.isFromPalette
        );
      }
    },
    [handlePieceDrop]
  );

  return { DragProvider, onDragEnd };
}
