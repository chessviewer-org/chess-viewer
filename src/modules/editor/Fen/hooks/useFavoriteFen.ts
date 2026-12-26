import { validateFEN } from 'problemist/fairy';
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo
} from 'react';

import { t } from '@/lib/language/translate';
import type { ActiveHistoryEntry } from '@/lib/types';
import type { NotificationType } from '@/modules/editor/Fen/components/FENInputField';
import {
  favoriteKeys,
  getPositionKey,
  setPositionFavorite
} from '@/modules/history/store/historySnapshot';

export interface FavoriteStore {
  cards: ActiveHistoryEntry[];
  setCards: Dispatch<SetStateAction<ActiveHistoryEntry[]>>;
}

interface UseFavoriteFenOptions extends FavoriteStore {
  fen: string;
  onNotification?:
    | ((message: string, type: NotificationType) => void)
    | undefined;
}

export function useFavoriteFen({
  fen,
  cards,
  setCards,
  onNotification
}: UseFavoriteFenOptions) {
  const favorites = useMemo(() => favoriteKeys(cards), [cards]);
  const isFavorite = favorites.has(getPositionKey(fen));

  const toggleFavorite = useCallback(() => {
    const trimmed = fen.trim();
    if (!trimmed) onNotification?.(t('FEN is empty'), 'error');
    else if (!validateFEN(trimmed))
      onNotification?.(t('Invalid FEN - cannot favorite'), 'error');
    else setCards((prev) => setPositionFavorite(prev, trimmed, !isFavorite));
  }, [fen, isFavorite, onNotification, setCards]);

  return { isFavorite, toggleFavorite };
}
