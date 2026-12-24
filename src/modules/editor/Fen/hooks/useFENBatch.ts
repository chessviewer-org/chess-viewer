import { createContext, useContext } from 'react';

export interface FENBatchContextValue {
  batchList: string[];
  addToBatch: (fen: string) => 'added' | 'duplicate' | 'limit' | 'invalid';
  removeFromBatch: (index: number) => void;
  clearBatch: () => void;
  updateBatchItem: (index: number, newFen: string) => boolean;
}

export const FENBatchContext = createContext<FENBatchContextValue | null>(null);

export function useFENBatch(): FENBatchContextValue {
  const context = useContext(FENBatchContext);
  if (!context) {
    throw new Error('useFENBatch must be used within FENBatchProvider');
  }
  return context;
}
