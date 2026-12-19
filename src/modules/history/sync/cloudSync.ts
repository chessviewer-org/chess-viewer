import { logger } from '@/lib/platform/logger';
import { supabase } from '@/modules/auth/core/Supabase';
import {
  acknowledgePushed,
  adoptGuestCards,
  applyRemoteCards,
  hasIndexedDb,
  readOutbox
} from '@/modules/history/store/historyDb';
import { historyOwner } from '@/modules/history/store/historyOwner';
import { announceHistoryChange } from '@/modules/history/store/historyUtils';

import {
  AccountChangedError,
  bindSyncToAccount,
  syncCards,
  type SyncStore
} from './cloudSyncEngine';
import { supabaseServer } from './cloudSyncServer';
import { migrateLegacyCloud, storedCursor } from './cloudSyncStorage';

export type {
  PulledCard,
  PushItem,
  PushResult,
  SyncCursor,
  SyncServer,
  SyncStore
} from './cloudSyncEngine';
export { syncCards } from './cloudSyncEngine';

const SYNC_DELAY_MS = 1500;
const SYNC_INTERVAL_MS = 5 * 60 * 1000;
const LOCK_NAME = 'chessviewer-history-sync';
const MISSING_FUNCTION_CODES = new Set(['PGRST202', '42883', '42P01']);

const idbStore: SyncStore = {
  outbox: readOutbox,
  applyRemote: applyRemoteCards,
  acknowledge: acknowledgePushed
};

function isMissingBackend(error: unknown): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String(error.code)
      : '';
  return MISSING_FUNCTION_CODES.has(code);
}

async function withLock<T>(run: () => Promise<T>): Promise<T> {
  return typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request(LOCK_NAME, run)
    : run();
}

let running: Promise<void> | null = null;
let queued = false;
let unavailable = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;

export function runCloudSync(): Promise<void> {
  if (running) {
    queued = true;
    return running;
  }
  running = (async () => {
    const userId = supabase.auth.getVerifiedSession()?.user.id;
    if (!userId) return;
    const isCurrent = () =>
      supabase.auth.getVerifiedSession()?.user.id === userId &&
      historyOwner() === userId;
    const { adopted, changed } = await withLock(async () => {
      if (!isCurrent()) throw new AccountChangedError();
      const adopted = await adoptGuestCards(userId);
      if (unavailable || !(await hasIndexedDb()))
        return { adopted, changed: [] };
      const bound = bindSyncToAccount(idbStore, supabaseServer, isCurrent);
      await migrateLegacyCloud(userId, isCurrent);
      return {
        adopted,
        changed: await syncCards(
          bound.store,
          bound.server,
          storedCursor(userId)
        )
      };
    });
    if (adopted > 0 || changed.length > 0) announceHistoryChange();
  })()
    .catch((error: unknown) => {
      if (error instanceof AccountChangedError) queued = true;
      else if (isMissingBackend(error)) {
        unavailable = true;
        logger.warn('History cloud sync is not set up on the server yet.');
      } else logger.error('History sync failed:', error);
    })
    .finally(() => {
      running = null;
      if (queued) {
        queued = false;
        scheduleCloudSync();
      }
    });
  return running;
}

export function scheduleCloudSync(delay = SYNC_DELAY_MS): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void runCloudSync();
  }, delay);
}

export function startCloudSync(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  const now = () => scheduleCloudSync(0);
  window.addEventListener('online', now);
  window.addEventListener('focus', now);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) now();
  });
  setInterval(now, SYNC_INTERVAL_MS);
  now();
}
