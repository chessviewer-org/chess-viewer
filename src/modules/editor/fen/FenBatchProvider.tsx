import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { localStore } from '@/lib/platform/browserStorage';
import { safeJSONParse } from '@/lib/utils/json';

import {
  FenBatchContext,
  type FenBatchContextValue
} from './hooks/useFenBatch';

const BATCH_STORAGE_KEY = 'fenBatchList';

function readBatchList(): string[] {
  const stored = safeJSONParse<unknown>(
    localStore.get(BATCH_STORAGE_KEY),
    null
  );
  return Array.isArray(stored)
    ? stored.filter((fen) => typeof fen === 'string')
    : [];
}

interface FenBatchProviderProps {
  children: ReactNode;
}

export function FenBatchProvider({ children }: FenBatchProviderProps) {
  const [batchList, setBatchList] = useState<string[]>(readBatchList);
  const storedList = useRef(batchList);

  useEffect(() => {
    if (storedList.current === batchList) return;
    storedList.current = batchList;
    if (batchList.length > 0)
      localStore.set(BATCH_STORAGE_KEY, JSON.stringify(batchList));
    else localStore.remove(BATCH_STORAGE_KEY);
  }, [batchList]);

  const addToBatch = useCallback(
    (fen: string): 'added' | 'duplicate' | 'limit' | 'invalid' => {
      if (typeof fen !== 'string') return 'invalid';
      const trimmed = fen.trim();
      if (!trimmed) return 'invalid';

      let result: 'added' | 'duplicate' | 'limit' | 'invalid' = 'invalid';
      setBatchList((prev) => {
        if (prev.some((f) => f.trim() === trimmed)) {
          result = 'duplicate';
          return prev;
        }
        if (prev.length >= ADVANCED_FEN_CONFIG.MAX_FENS) {
          result = 'limit';
          return prev;
        }
        result = 'added';
        return [...prev, fen];
      });
      return result;
    },
    []
  );

  const removeFromBatch = useCallback((index: number) => {
    setBatchList((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearBatch = useCallback(() => {
    setBatchList([]);
  }, []);

  const updateBatchItem = useCallback((index: number, newFen: string) => {
    if (typeof newFen !== 'string') return false;
    setBatchList((prev) => {
      const updated = [...prev];
      updated[index] = newFen;
      return updated;
    });
    return true;
  }, []);

  const value = useMemo<FenBatchContextValue>(
    () => ({
      batchList,
      addToBatch,
      removeFromBatch,
      clearBatch,
      updateBatchItem
    }),
    [batchList, addToBatch, removeFromBatch, clearBatch, updateBatchItem]
  );

  return (
    <FenBatchContext.Provider value={value}>
      {children}
    </FenBatchContext.Provider>
  );
}
