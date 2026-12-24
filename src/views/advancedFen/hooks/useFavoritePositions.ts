import { useCallback, useMemo } from 'react';

import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import {
  favoriteKeys,
  getPositionKey,
  setPositionFavorite
} from '@/modules/history/store/historySnapshot';

export function useFavoritePositions() {
  const { cards, setCards } = useHistoryStore();
  const favorites = useMemo(() => favoriteKeys(cards), [cards]);

  const toggleFavorite = useCallback(
    (fen: string) => {
      const isFavorite = favorites.has(getPositionKey(fen));
      setCards((prev) => setPositionFavorite(prev, fen.trim(), !isFavorite));
    },
    [favorites, setCards]
  );

  return { favorites, toggleFavorite };
}
