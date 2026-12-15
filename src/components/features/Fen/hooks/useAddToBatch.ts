import { useCallback } from 'react';

import { useFENBatch } from '@/shared/contexts/FENBatchContext';
import { validateFEN } from '@/shared/utils/fenParser';

type Notify = (message: string, type: 'error' | 'warning' | 'info') => void;

export function useAddToBatch(fen: string, onNotification: Notify | undefined) {
  const { addToBatch, batchList, removeFromBatch } = useFENBatch();
  const trimmed = fen.trim();
  const batchIndex = trimmed
    ? batchList.findIndex((item) => item.trim() === trimmed)
    : -1;

  const toggle = useCallback(() => {
    if (batchIndex >= 0) {
      removeFromBatch(batchIndex);
      return;
    }
    if (!trimmed) {
      onNotification?.('FEN is empty', 'error');
      return;
    }
    if (!validateFEN(trimmed)) {
      onNotification?.('Invalid FEN - cannot add to batch', 'error');
      return;
    }
    if (addToBatch(trimmed) === 'limit')
      onNotification?.('Maximum limit of 10 FENs reached', 'error');
  }, [addToBatch, batchIndex, onNotification, removeFromBatch, trimmed]);

  return { toggle, inBatch: batchIndex >= 0 };
}
