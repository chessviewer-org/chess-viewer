import { useCallback } from 'react';

import { DragProvider } from '@/components/interactions/Editor/components/DragProvider';
import type { ChessDragData } from '@/shared/constants';
import type { BoardCell } from '@/shared/types';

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
