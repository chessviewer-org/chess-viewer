import { useMemo } from 'react';

import type {
  ActiveHistoryEntry,
  HistoryEntryMeta,
  HistoryFilters
} from '@/lib/types';
import {
  collectTags,
  filterHistory
} from '@/modules/history/store/historyQuery';

export function useHistoryStats(
  rawHistory: ActiveHistoryEntry[],
  rawArchive: HistoryEntryMeta[],
  favoritesFilters: HistoryFilters
) {
  const favoritesData = useMemo(
    () =>
      filterHistory(
        rawHistory.filter((entry) => entry.isFavorite),
        favoritesFilters
      ),
    [rawHistory, favoritesFilters]
  );

  const counts = useMemo(
    () => ({
      active: rawHistory.length,
      favorites: rawHistory.filter((entry) => entry.isFavorite).length,
      archive: rawArchive.length
    }),
    [rawHistory, rawArchive]
  );

  const knownTags = useMemo(
    () => collectTags([...rawHistory, ...rawArchive]),
    [rawHistory, rawArchive]
  );

  return { favoritesData, counts, knownTags };
}
