import { touchEntry } from '@chessviewer-org/chess-viewer';
import { useMemo } from 'react';

import type {
  ActiveHistoryEntry,
  HistoryConflict,
  HistoryEntryMeta,
  HistoryFilters
} from '@/lib/types';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import { changeLifecycle } from '@/modules/history/store/historyLifecycle';
import { withMeta } from '@/modules/history/store/historyMeta';
import { filterHistory } from '@/modules/history/store/historyQuery';
import { revise } from '@/modules/history/store/historyRevision';
import {
  type ConflictAction,
  detachDraft,
  isActive,
  mergeImported,
  resolveConflict as resolveConflictIn
} from '@/modules/history/store/historySnapshot';

type Card = ActiveHistoryEntry;

export function useFENHistory(
  historyFilters: HistoryFilters,
  archiveFilters: HistoryFilters
) {
  const { cards, setCards, isHydrated } = useHistoryStore();
  const history = useMemo(() => cards.filter(isActive), [cards]);
  const archive = useMemo(
    () => cards.filter((card) => card.state === 'archived'),
    [cards]
  );

  const update = (ids: Iterable<number>, change: (card: Card) => Card) => {
    const targets = new Set(ids);
    setCards((prev) =>
      prev.map((card) => (targets.has(card.id) ? change(card) : card))
    );
  };

  const setFavorite = (ids: number[], isFavorite: boolean) =>
    update(ids, (card) =>
      card.isFavorite === isFavorite
        ? card
        : revise({ ...detachDraft(card), isFavorite }, card)
    );

  const updateMeta = (id: number, meta: HistoryEntryMeta) =>
    update([id], (card) =>
      touchEntry(revise(detachDraft(withMeta(card, meta)), card))
    );

  const resolveConflict = (
    id: number,
    conflict: HistoryConflict,
    action: ConflictAction
  ) => setCards((prev) => resolveConflictIn(prev, id, conflict, action));

  const importEntries = (entries: Card[]) =>
    setCards((prev) => mergeImported(prev, entries));

  const setLifecycle = (
    ids: number[],
    state: 'active' | 'archived' | 'deleted'
  ) => setCards((prev) => changeLifecycle(prev, ids, state));

  const fenHistory = useMemo(
    () => filterHistory(history, historyFilters),
    [history, historyFilters]
  );
  const filteredArchive = useMemo(
    () => filterHistory(archive, archiveFilters),
    [archive, archiveFilters]
  );

  return {
    isHydrated,
    fenHistory,
    rawHistory: history,
    archive: filteredArchive,
    rawArchive: archive,

    setFavorite,
    updateMeta,
    resolveConflict,
    importEntries,

    archiveHistoryEntries: (ids: number[]) => setLifecycle(ids, 'archived'),
    reactivateArchivedEntries: (ids: number[]) => setLifecycle(ids, 'active'),
    deleteFromArchive: (ids: number[]) => setLifecycle(ids, 'deleted')
  };
}
