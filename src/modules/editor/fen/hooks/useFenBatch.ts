import { createContext, useContext } from 'react';

export interface FenBatchContextValue {
  batchList: string[];
  addToBatch: (fen: string) => 'added' | 'duplicate' | 'limit' | 'invalid';
  removeFromBatch: (index: number) => void;
  clearBatch: () => void;
  updateBatchItem: (index: number, newFen: string) => boolean;
}

export const FenBatchContext = createContext<FenBatchContextValue | null>(null);

export function useFenBatch(): FenBatchContextValue {
  const context = useContext(FenBatchContext);
  if (!context) {
    throw new Error('useFenBatch must be used within FenBatchProvider');
  }
  return context;
}
