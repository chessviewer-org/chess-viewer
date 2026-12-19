import { useMemo, useState } from 'react';

import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import {
  getFENValidationError,
  MAX_POSITION_LENGTH,
  validateFEN
} from '@/lib/chess/fenParser';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { logger } from '@/lib/platform/logger';
import { useFENBatch } from '@/modules/editor/Fen/FENBatchContext';
import { splitImportedPositions } from '@/views/advancedFen/utils/positionModel';

const { MAX_FENS, STORAGE_KEYS } = ADVANCED_FEN_CONFIG;
export const MIN_FEN_SLOTS = 3;

export function useFenList() {
  const {
    batchList,
    removeFromBatch,
    updateBatchItem,
    addToBatch,
    clearBatch
  } = useFENBatch();
  const [pastedIndex, setPastedIndex] = useState<number | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<number | null>(null);
  const [favorites, setFavorites] = useLocalStorage<Record<string, boolean>>(
    STORAGE_KEYS.FAVORITES,
    {}
  );

  const fens = useMemo(() => {
    const slots = batchList.map((f) =>
      typeof f === 'string' ? f.slice(0, MAX_POSITION_LENGTH) : ''
    );
    while (slots.length < MIN_FEN_SLOTS) slots.push('');
    if (slots.every((f) => f.trim()) && slots.length < MAX_FENS) slots.push('');
    return slots;
  }, [batchList]);

  const validFens = useMemo(
    () => fens.filter((f) => f.trim() && validateFEN(f)),
    [fens]
  );

  const fenErrors = useMemo(() => {
    const errors: Record<number, string> = {};
    fens.forEach((f, i) => {
      const error = f.trim() ? getFENValidationError(f.trim()) : null;
      if (error) errors[i] = error;
    });
    return errors;
  }, [fens]);

  function updateFen(idx: number, val: string) {
    const value = String(val || '').slice(0, MAX_POSITION_LENGTH);
    const trimmed = value.trim();
    if (
      trimmed &&
      batchList.some((f, i) => i !== idx && f.trim() === trimmed)
    ) {
      setDuplicateWarning(idx);
      setTimeout(() => setDuplicateWarning(null), 3000);
      return;
    }
    if (idx < batchList.length) updateBatchItem(idx, value);
    else if (trimmed && batchList.length < MAX_FENS) addToBatch(trimmed);
  }

  function removeFen(i: number) {
    if (i >= batchList.length) return;
    removeFromBatch(i);
    const fen = batchList[i];
    if (fen)
      setFavorites((p) => {
        const { [fen]: _removed, ...rest } = p;
        return rest;
      });
  }

  async function pasteFen(i: number) {
    try {
      const text = (await navigator.clipboard.readText())?.trim();
      if (!text) return;
      updateFen(i, text);
      setPastedIndex(i);
      setTimeout(() => setPastedIndex(null), 2000);
    } catch (e) {
      logger.error('Clipboard read failed', e);
    }
  }

  function addImported(text: string): { added: number; skipped: number } {
    const positions = splitImportedPositions(text);
    const added = positions.filter(
      (position) => validateFEN(position) && addToBatch(position) === 'added'
    ).length;
    return { added, skipped: positions.length - added };
  }

  return {
    batchList,
    fens,
    validFens,
    fenErrors,
    favorites,
    pastedIndex,
    duplicateWarning,
    updateFen,
    addImported,
    clearBatch,
    removeFen,
    pasteFen,
    toggleFavorite: (fen: string) => {
      if (validateFEN(fen)) setFavorites((p) => ({ ...p, [fen]: !p[fen] }));
    }
  };
}
