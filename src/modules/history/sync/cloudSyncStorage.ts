import { safeJSONParse } from '@/lib/utils/json';
import { storageKeys } from '@/lib/utils/storageKeys';
import { syncStorage } from '@/modules/auth/storage/syncStorage';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';
import { CURSOR_PREFIX } from '@/modules/history/store/historyDbCore';
import {
  sanitizeArchive,
  sanitizeEntries
} from '@/modules/history/store/historySanitize';

import { AccountChangedError, type SyncCursor } from './cloudSyncEngine';

const MIGRATED_PREFIX = 'chessviewer-history-migrated:';

export function storedCursor(userId: string): SyncCursor {
  const key = `${CURSOR_PREFIX}${userId}`;
  return {
    get: () => {
      const value = Number(localStorage.getItem(key));
      return Number.isSafeInteger(value) && value > 0 ? value : 0;
    },
    set: (seq) => localStorage.setItem(key, String(seq))
  };
}

export function resetSyncCursors(): void {
  for (const key of storageKeys(localStorage))
    if (key.startsWith(CURSOR_PREFIX)) localStorage.removeItem(key);
}

async function readLegacyDataset(base: string): Promise<unknown[]> {
  let entries: unknown[] = [];
  for (let index = 0; ; index++) {
    const stored = await syncStorage.read(
      index === 0 ? base : `${base}:${index}`
    );
    if (!stored) return entries;
    const parsed = safeJSONParse<unknown>(stored.value, []);
    if (Array.isArray(parsed)) entries = entries.concat(parsed);
  }
}

export async function migrateLegacyCloud(
  userId: string,
  isCurrent: () => boolean
): Promise<void> {
  const key = `${MIGRATED_PREFIX}${userId}`;
  if (localStorage.getItem(key)) return;
  const [history, archive, local] = await Promise.all([
    readLegacyDataset('fen-history'),
    readLegacyDataset('fen-archive'),
    loadCards()
  ]);
  if (!isCurrent()) throw new AccountChangedError();
  const active = sanitizeEntries(history);
  const known = new Set([...active, ...local].map((card) => card.id));
  const archived = sanitizeArchive(archive).filter(
    (card) => !known.has(card.id)
  );
  if (active.length + archived.length > 0)
    await writeCards([...active, ...archived], userId);
  localStorage.setItem(key, '1');
}
