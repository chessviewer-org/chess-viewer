import { calculateStatus } from '@chessviewer-org/chess-viewer';

import type {
  BaseHistoryEntry,
  HistoryEntryMeta,
  HistoryFilters,
  HistorySort
} from '@/lib/types';

import { describePosition, displayTitle } from './historyMeta';

type QueryEntry = BaseHistoryEntry &
  HistoryEntryMeta & { archivedAt?: number | undefined };

function searchText(entry: QueryEntry): string {
  const info = describePosition(entry.fen);
  return [
    entry.fen,
    entry.title,
    entry.note,
    entry.tags?.join(' '),
    info.title,
    info.author,
    info.stipulation,
    info.conditions
  ]
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
}

function activityOf(entry: QueryEntry): number {
  return entry.archivedAt ?? entry.lastActiveAt;
}

function compareBy(sort: HistorySort) {
  return (a: QueryEntry, b: QueryEntry): number => {
    if (sort === 'created') return b.createdAt - a.createdAt;
    if (sort === 'title') {
      const left = displayTitle(a);
      const right = displayTitle(b);
      if (Boolean(left) !== Boolean(right)) return left ? -1 : 1;
      return (
        left.localeCompare(right, undefined, { sensitivity: 'base' }) ||
        activityOf(b) - activityOf(a)
      );
    }
    return activityOf(b) - activityOf(a);
  };
}

export function filterHistory<T extends QueryEntry>(
  entries: T[],
  filters: HistoryFilters
): T[] {
  const needle = filters.fenSearch?.trim().toLowerCase();
  const tag = filters.tag?.toLowerCase();
  return entries
    .filter((entry) => {
      if (
        filters.status &&
        calculateStatus(entry.lastActiveAt) !== filters.status
      )
        return false;
      if (filters.source && entry.source !== filters.source) return false;
      if (filters.favoritesOnly && !entry.isFavorite) return false;
      if (filters.dateFrom !== undefined && entry.createdAt < filters.dateFrom)
        return false;
      if (filters.dateTo !== undefined && entry.createdAt > filters.dateTo)
        return false;
      if (tag && !entry.tags?.some((value) => value.toLowerCase() === tag))
        return false;
      if (filters.kind && describePosition(entry.fen).kind !== filters.kind)
        return false;
      return !needle || searchText(entry).includes(needle);
    })
    .sort(compareBy(filters.sort ?? 'recent'));
}

export function collectTags(entries: HistoryEntryMeta[]): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const entry of entries)
    for (const label of entry.tags ?? []) {
      const key = label.toLowerCase();
      const known = counts.get(key);
      if (known) known.count++;
      else counts.set(key, { label, count: 1 });
    }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .map((item) => item.label);
}
