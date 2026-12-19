import { safeJSONParse } from '@chessviewer-org/chess-viewer';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import {
  AVAILABLE_PIECE_SETS,
  type PieceSort,
  sortPieceSets
} from '@/lib/pieces/pieceUtils';
import { logger } from '@/lib/platform/logger';
import { hydrateFromSync } from '@/modules/auth/storage/syncHydration';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

export function usePieceSort() {
  const [pieceSort, setPieceSort] = useLocalStorage<PieceSort>(
    'cv_piece_sort',
    'popular'
  );
  const sortedPieceSets = useMemo(() => sortPieceSets(pieceSort), [pieceSort]);
  return { pieceSort, setPieceSort, sortedPieceSets };
}

const PIECE_STYLE_KEY = 'chess-piece-style';
const DEFAULT_PIECE_STYLE = 'cburnett';

const VALID_PIECE_IDS = new Set(AVAILABLE_PIECE_SETS.map((p) => p.id));

function normalizePieceId(value: unknown): string {
  return typeof value === 'string' && VALID_PIECE_IDS.has(value)
    ? value
    : DEFAULT_PIECE_STYLE;
}

export function useBoardPieceSet(
  accountId: string | null
): [string, (id: string) => void] {
  const [pieceStyle, setPieceStyle] = useLocalStorage<string>(
    PIECE_STYLE_KEY,
    DEFAULT_PIECE_STYLE
  );

  const selectionVersion = useRef(0);
  useEffect(() => {
    if (accountId === null) return;
    const version = selectionVersion.current;
    let cancelled = false;
    void hydrateFromSync(
      PIECE_STYLE_KEY,
      (decoded) => setPieceStyle(normalizePieceId(decoded)),
      () => cancelled || selectionVersion.current !== version,
      'piece set'
    );
    return () => {
      cancelled = true;
    };
  }, [accountId, setPieceStyle]);

  useEffect(() => {
    const restore = (event: StorageEvent) => {
      if (event.key !== PIECE_STYLE_KEY && event.key !== null) return;
      selectionVersion.current++;
      setPieceStyle(
        normalizePieceId(safeJSONParse(event.newValue ?? 'null', null))
      );
    };
    window.addEventListener('storage', restore);
    return () => window.removeEventListener('storage', restore);
  }, [setPieceStyle]);

  const select = useCallback(
    (id: string) => {
      selectionVersion.current++;
      const valid = normalizePieceId(id);
      setPieceStyle(valid);
      try {
        if (syncStorage)
          void syncStorage.set(PIECE_STYLE_KEY, JSON.stringify(valid));
      } catch (err: unknown) {
        logger.error('Failed to sync piece set:', err);
      }
    },
    [setPieceStyle]
  );

  return [normalizePieceId(pieceStyle), select];
}
