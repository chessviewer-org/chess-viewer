import { sortByMostRecent } from '@chessviewer-org/chess-viewer';

import { logger } from '@/lib/platform/logger';
import type { ActiveHistoryEntry } from '@/lib/types';

import { loadCards, writeCards } from './historyDb';
import { historyOwner, subscribeHistoryOwner } from './historyOwner';
import { fingerprint, mergeNewest } from './historyRevision';

const CHANNEL_NAME = 'chessviewer-history';
const PRELOAD_TIMEOUT_MS = 250;
const CHANGE_EVENT = 'changed';
const persisted = new Map<number, string>();
const localChanges = new EventTarget();
let channel: BroadcastChannel | null | undefined;
let latest: ActiveHistoryEntry[] | null = null;

subscribeHistoryOwner(() => {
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
  const owner = historyOwner();
  const cards = await Promise.race([
    loadCards(),
    new Promise<null>((resolve) =>
      setTimeout(resolve, PRELOAD_TIMEOUT_MS, null)
    )
  ]);
  if (!cards || latest !== null || historyOwner() !== owner) return;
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
): Promise<ActiveHistoryEntry[]> {
  const owner = historyOwner();
  try {
    const puts = history.filter(
      (entry) => persisted.get(entry.id) !== fingerprint(entry)
    );
    if (puts.length === 0) return [];
    const merged = await writeCards(puts, owner);
    announceHistoryChange();
    if (historyOwner() !== owner) return [];
    const local = new Map(puts.map((entry) => [entry.id, fingerprint(entry)]));
    for (const entry of merged) persisted.set(entry.id, fingerprint(entry));
    return merged.filter((entry) => local.get(entry.id) !== fingerprint(entry));
  } catch (error) {
    logger.error('Save failed', error);
    return [];
  }
}
