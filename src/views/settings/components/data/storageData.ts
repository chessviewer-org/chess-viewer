import { localStore } from '@/lib/platform/browserStorage';
import { mirrorWorkspaceValue } from '@/lib/platform/workspaceStore';
import { safeJSONParse } from '@/lib/utils/json';
import { storageKeys } from '@/lib/utils/storageKeys';
import {
  clearEvaluations,
  evaluationBytes
} from '@/modules/analysis/session/evaluationStore';
import {
  loadCards,
  wipeCards,
  writeCards
} from '@/modules/history/store/historyDb';
import {
  sanitizeArchive,
  sanitizeEntries
} from '@/modules/history/store/historySanitize';
import {
  isActive,
  mergeImported
} from '@/modules/history/store/historySnapshot';
import { announceHistoryChange } from '@/modules/history/store/historyUtils';
import { resetSyncCursors } from '@/modules/history/sync/cloudSyncStorage';

const MAX_BACKUP_BYTES = 64 * 1024 * 1024;
const MAX_VALUE_LENGTH = 1_000_000;

const HISTORY_KEY = 'fen-history';
const ARCHIVE_KEY = 'fen-archive';

export async function loadHistoryBackup(): Promise<Record<string, string>> {
  const cards = await loadCards();
  const backup: Record<string, string> = {};
  const active = cards.filter(isActive);
  const archived = cards.filter((card) => card.state === 'archived');
  if (active.length > 0) backup[HISTORY_KEY] = JSON.stringify(active);
  if (archived.length > 0) backup[ARCHIVE_KEY] = JSON.stringify(archived);
  return backup;
}

export async function importHistoryBackup(data: Record<string, unknown>) {
  const read = (key: string) =>
    safeJSONParse<unknown>(
      typeof data[key] === 'string' ? data[key] : null,
      []
    );
  const imported = [
    ...sanitizeEntries(read(HISTORY_KEY)),
    ...sanitizeArchive(read(ARCHIVE_KEY))
  ];
  if (imported.length === 0) return;
  await writeCards(mergeImported(await loadCards(), imported));
  announceHistoryChange();
}

export async function clearHistoryData(): Promise<void> {
  await wipeCards();
  resetSyncCursors();
  announceHistoryChange();
}

export const STORAGE_CATEGORIES = [
  {
    id: 'board',
    label: 'Board & display',
    keys: [
      'chess-fen',
      'fairy-position',
      'analysis-tree-standard',
      'analysis-tree-fairy',
      'analysis-backup-standard',
      'analysis-backup-fairy',
      'analysis-open-standard',
      'analysis-open-fairy',
      'stockfish-enabled',
      'popeye-enabled',
      'stockfish-threat-position',
      'stockfish-analysis-settings',
      'popeye-analysis-settings',
      'fairy-studio-tab',
      'fairy-olive-entry',
      'chess-piece-style',
      'chess-light-square',
      'chess-dark-square',
      'chess-board-size',
      'chess-flipped',
      'chess-file-name',
      'chess-export-quality',
      'chess-print-caption'
    ]
  },
  {
    id: 'history',
    label: 'History & favorites',
    keys: ['fenBatchList', 'advanced-fen-position-settings']
  },
  {
    id: 'themes',
    label: 'Custom themes',
    keys: ['custom-theme-presets']
  },
  {
    id: 'preferences',
    label: 'Preferences',
    keys: [
      'cv_theme_mode',
      'chess-theme',
      'cv_contrast',
      'cv_language',
      'cv_color_vision',
      'cv_reduced_motion',
      'cv_drag_sensitivity',
      'cv_square_pattern',
      'cv_piece_sort',
      'enforce-rules-standard',
      'enforce-rules-fairy',
      'fairy-palette-tab',
      'fairy-palette-rotation',
      'fairy-marker-color',
      'fairy-named-color',
      'fairy-named-attributes',
      'fen-history-skip-delete-confirm'
    ]
  }
] as const;

export const STORAGE_KEYS = STORAGE_CATEGORIES.flatMap((c) => c.keys);

export function bytesForKeys(keys: readonly string[]): number {
  let total = 0;
  for (const key of keys) {
    const value = localStore.get(key);
    if (value !== null) total += key.length + value.length;
  }
  return total;
}

export function otherStoredBytes(): number {
  const known = new Set<string>(STORAGE_KEYS);
  let total = 0;
  for (const key of storageKeys(localStorage)) {
    if (known.has(key)) continue;
    total += key.length + (localStore.get(key)?.length ?? 0);
  }
  return total;
}

export const loadEvaluationBytes = () => evaluationBytes().catch(() => 0);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const clearBoardEvaluations = () => clearEvaluations().catch(() => {});

export function parseBackup(text: string): Record<string, unknown> | null {
  const data = safeJSONParse<unknown>(text, null);
  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : null;
}

export function restoreStoredValues(data: Record<string, unknown>) {
  for (const key of STORAGE_KEYS) {
    const raw = data[key];
    if (!Object.hasOwn(data, key) || typeof raw !== 'string') continue;
    if (raw.length > MAX_VALUE_LENGTH) continue;
    const parsed = safeJSONParse<unknown>(raw, null);
    const value = parsed === null ? raw : JSON.stringify(parsed);
    localStorage.setItem(key, value);
    mirrorWorkspaceValue(key, value);
  }
}

export function collectStoredValues(): Record<string, string> {
  const data: Record<string, string> = {};
  for (const key of STORAGE_KEYS) {
    const value = localStore.get(key);
    if (value !== null) data[key] = value;
  }
  return data;
}

export const isBackupTooLarge = (file: File) => file.size > MAX_BACKUP_BYTES;
