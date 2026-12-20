export type HistorySource = 'manual' | 'export' | 'drag';
export type ArchiveSource = 'auto' | 'manual';
export type FreshnessStatus = 'green' | 'yellow' | 'red';

export interface BaseHistoryEntry {
  id: number;
  fen: string;
  createdAt: number;
  lastActiveAt: number;
  source: HistorySource;
  isFavorite: boolean;
}

export interface ActiveHistoryEntry extends BaseHistoryEntry {
  dragSessionId?: string;
}

export interface ArchivedHistoryEntry extends BaseHistoryEntry {
  archivedAt: number;
  archiveSource: ArchiveSource;
}

export interface HistoryFilters {
  fenSearch?: string;
  dateFrom?: number;
  dateTo?: number;
  status?: FreshnessStatus;
  source?: HistorySource;
  favoritesOnly?: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * DAY_MS;
const THIRTY_DAYS_MS = 30 * DAY_MS;
const NINETY_DAYS_MS = 90 * DAY_MS;

export function calculateStatus(lastActiveAt: number): FreshnessStatus {
  const age = Date.now() - lastActiveAt;
  if (age < SEVEN_DAYS_MS) return 'green';
  if (age < THIRTY_DAYS_MS) return 'yellow';
  return 'red';
}

export function createHistoryEntry(
  fen: string,
  source: HistorySource,
  dragSessionId?: string
): ActiveHistoryEntry {
  const now = Date.now();
  return {
    id: now,
    fen,
    createdAt: now,
    lastActiveAt: now,
    source,
    isFavorite: false,
    ...(dragSessionId ? { dragSessionId } : {})
  };
}

export function touchEntry<T extends BaseHistoryEntry>(entry: T): T {
  return { ...entry, lastActiveAt: Date.now() };
}

export function sortByMostRecent<T extends { lastActiveAt: number }>(
  entries: T[]
): T[] {
  return [...entries].sort((a, b) => b.lastActiveAt - a.lastActiveAt);
}

export function partitionByArchiveStatus<T extends ActiveHistoryEntry>(
  entries: T[]
): { active: T[]; toArchive: T[] } {
  const active: T[] = [];
  const toArchive: T[] = [];
  const now = Date.now();
  for (const entry of entries) {
    if (entry.isFavorite || now - entry.lastActiveAt < NINETY_DAYS_MS) {
      active.push(entry);
    } else {
      toArchive.push(entry);
    }
  }
  return { active, toArchive };
}
