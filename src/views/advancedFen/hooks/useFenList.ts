import {
  getFENValidationError,
  MAX_POSITION_LENGTH,
  validateFEN
} from 'problemist/fairy';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { logger } from '@/lib/platform/logger';
import { useFENBatch } from '@/modules/editor/Fen/hooks/useFENBatch';
import { splitImportedPositions } from '@/views/advancedFen/utils/positionModel';

const { MAX_FENS } = ADVANCED_FEN_CONFIG;
export const MIN_FEN_SLOTS = 3;

const DUPLICATE_WARNING_MS = 3000;
const PASTED_FEEDBACK_MS = 2000;

function useFlashedIndex(duration: number) {
  const [index, setIndex] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flash = useCallback(
    (next: number) => {
      clearTimeout(timer.current);
      setIndex(next);
      timer.current = setTimeout(() => setIndex(null), duration);
    },
    [duration]
  );
  return [index, flash] as const;
}

export function useFenList() {
  const {
    batchList,
    removeFromBatch,
    updateBatchItem,
    addToBatch,
    clearBatch
  } = useFENBatch();
  const [pastedIndex, flashPasted] = useFlashedIndex(PASTED_FEEDBACK_MS);
  const [duplicateWarning, flashDuplicate] =
    useFlashedIndex(DUPLICATE_WARNING_MS);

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

  function updateFen(idx: number, val: string): boolean {
    const value = String(val || '').slice(0, MAX_POSITION_LENGTH);
    const trimmed = value.trim();
    if (
      trimmed &&
      batchList.some((f, i) => i !== idx && f.trim() === trimmed)
    ) {
      flashDuplicate(idx);
      return false;
    }
    if (idx < batchList.length) {
      updateBatchItem(idx, value);
      return true;
    }
    return trimmed !== '' && addToBatch(trimmed) === 'added';
  }

  async function pasteFen(i: number) {
    try {
      const text = (await navigator.clipboard.readText())?.trim();
      if (!text) return;
      if (updateFen(i, text)) flashPasted(i);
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
    pastedIndex,
    duplicateWarning,
    updateFen,
    addImported,
    clearBatch,
    removeFen: removeFromBatch,
    pasteFen
  };
}
