import type { PieceSymbol } from 'problemist';

import type {
  ActiveHistoryEntry as PackageActiveEntry,
  ArchivedHistoryEntry as PackageArchivedEntry,
  HistoryFilters as PackageHistoryFilters
} from '@/lib/history/entries';

export type {
  ArchivedHistoryEntry,
  ArchiveSource,
  BaseHistoryEntry,
  FreshnessStatus,
  HistorySource
} from '@/lib/history/entries';
export * from 'problemist';

export interface PieceSet {
  id: string;
  name: string;
}

export type HistoryKind = 'standard' | 'fairy' | 'popeye';
export type HistorySort = 'recent' | 'created' | 'title';

export type HistoryState = 'active' | 'archived' | 'deleted';

export type RevisionGroup =
  | 'composition'
  | 'title'
  | 'note'
  | 'tags'
  | 'favorite'
  | 'lifecycle'
  | 'conflicts';

export type ConflictField = 'composition' | 'title' | 'note' | 'tags';

export interface Revision {
  c: number;
  a: string;
  v: Record<string, number>;
}

export interface HistoryConflict {
  field: ConflictField;
  value: string | string[];
  rev: Revision;
}

export interface HistoryEntryMeta {
  title?: string;
  note?: string;
  tags?: string[];
  updatedAt?: number | undefined;
  revs?: Partial<Record<RevisionGroup, Revision>> | undefined;
  conflicts?: HistoryConflict[] | undefined;
}

export interface ActiveHistoryEntry
  extends PackageActiveEntry, HistoryEntryMeta {
  state?: HistoryState | undefined;
  archivedAt?: number | undefined;
  archiveSource?: PackageArchivedEntry['archiveSource'] | undefined;
}

export interface HistoryFilters extends PackageHistoryFilters {
  kind?: HistoryKind | undefined;
  tag?: string | undefined;
  sort?: HistorySort | undefined;
}

export type BoardCell = PieceSymbol | (string & {});

interface AdvancedFenIntervalOption {
  value: number;
  label: string;
}

export interface AdvancedFenConfig {
  MAX_FENS: number;
  DEFAULT_FENS: string[];
  DEFAULT_INTERVAL: number;
  INTERVAL_OPTIONS: AdvancedFenIntervalOption[];
  TABS: {
    POSITIONS: string;
    PREVIEW: string;
    EXPORT: string;
  };
  STORAGE_KEYS: {
    HISTORY: string;
    FAVORITES: string;
  };
}

export type ChessBoard = BoardCell[][];
export function isChessBoard(b: unknown): b is ChessBoard {
  return (
    Array.isArray(b) &&
    b.length === 8 &&
    b.every((row) => Array.isArray(row) && row.length === 8)
  );
}
