import { validateFEN } from 'problemist/fairy';
import { useCallback } from 'react';

import { t } from '@/lib/language/translate';
import { useFenBatch } from '@/modules/editor/fen/hooks/useFenBatch';

type Notify = (message: string, type: 'error' | 'warning' | 'info') => void;

export function useAddToBatch(fen: string, onNotification: Notify | undefined) {
  const { addToBatch, batchList, removeFromBatch } = useFenBatch();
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
      onNotification?.(t('FEN is empty'), 'error');
      return;
    }
    if (!validateFEN(trimmed)) {
      onNotification?.(t('Invalid FEN - cannot add to batch'), 'error');
      return;
    }
    if (addToBatch(trimmed) === 'limit')
      onNotification?.(t('Maximum limit of 10 FENs reached'), 'error');
  }, [addToBatch, batchIndex, onNotification, removeFromBatch, trimmed]);

  return { toggle, inBatch: batchIndex >= 0 };
}
