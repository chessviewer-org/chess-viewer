export interface FENHistoryEntry {
  id: number;
  title?: string | undefined;
  note?: string | undefined;
  tags?: string[] | undefined;
  dragSessionId?: string | undefined;
  conflicts?: unknown[] | undefined;
  fen: string;
  isFavorite: boolean;
  lastActiveAt?: number;
  createdAt?: number;
  timestamp?: number;
  archivedAt?: number | undefined;
  source?: string;
}
