import { sortByMostRecent } from '@/lib/history/entries';
import { reportStorageFailure } from '@/lib/platform/storageHealth';
import type { ActiveHistoryEntry } from '@/lib/types';
import {
  accountOwner,
  subscribeAccountOwner
} from '@/modules/auth/core/accountOwner';
import { fingerprint } from '@/modules/history/sync/revisionVector';

import { loadCards, writeCards } from './historyDb';
import { mergeNewest } from './historyRevision';

const CHANNEL_NAME = 'chessviewer-history';
const PRELOAD_TIMEOUT_MS = 2000;
const CHANGE_EVENT = 'changed';
const persisted = new Map<number, string>();
const localChanges = new EventTarget();
let channel: BroadcastChannel | null | undefined;
let latest: ActiveHistoryEntry[] | null = null;

subscribeAccountOwner(() => {
  latest = null;
  persisted.clear();
});

function getChannel(): BroadcastChannel | null {
  if (channel === undefined)
    channel =
      typeof window !== 'undefined' && 'BroadcastChannel' in window
        ? new BroadcastChannel(CHANNEL_NAME)
        : null;
  return channel;
}

export function announceHistoryChange(): void {
  getChannel()?.postMessage(CHANGE_EVENT);
  localChanges.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeHistoryChanges(onChange: () => void): () => void {
  const source = getChannel();
  source?.addEventListener('message', onChange);
  localChanges.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    source?.removeEventListener('message', onChange);
    localChanges.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function latestCards(): ActiveHistoryEntry[] | null {
  return latest;
}

export function rememberLatestCards(cards: ActiveHistoryEntry[]): void {
  latest = cards;
}

export async function preloadCards(): Promise<void> {
  if (latest !== null) return;
  const owner = accountOwner();
  const cards = await Promise.race([
    loadCards(),
    new Promise<null>((resolve) =>
      setTimeout(resolve, PRELOAD_TIMEOUT_MS, null)
    )
  ]);
  if (!cards || latest !== null || accountOwner() !== owner) return;
  rememberPersisted(cards);
  latest = sortByMostRecent(cards);
}

export function rememberPersisted(entries: ActiveHistoryEntry[]): void {
  persisted.clear();
  for (const entry of entries) persisted.set(entry.id, fingerprint(entry));
}

export function reconcileWithStore(
  local: ActiveHistoryEntry[],
  stored: ActiveHistoryEntry[]
): ActiveHistoryEntry[] {
  const pending = local.filter(
    (entry) => persisted.get(entry.id) !== fingerprint(entry)
  );
  return sortByMostRecent(mergeNewest(pending, stored));
}

export function sameCards(
  a: ActiveHistoryEntry[],
  b: ActiveHistoryEntry[]
): boolean {
  return (
    a.length === b.length &&
    a.every((card, index) => {
      const other = b[index];
      return (
        card === other || (!!other && fingerprint(card) === fingerprint(other))
      );
    })
  );
}

export async function persistHistory(
  history: ActiveHistoryEntry[]
): Promise<void> {
  const owner = accountOwner();
  try {
    const puts = history.filter(
      (entry) => persisted.get(entry.id) !== fingerprint(entry)
    );
    if (puts.length === 0) return;
    const merged = await writeCards(puts, owner);
    announceHistoryChange();
    if (accountOwner() !== owner) return;
    for (const entry of merged) persisted.set(entry.id, fingerprint(entry));
  } catch (error) {
    reportStorageFailure('Could not save the history', error);
  }
}
