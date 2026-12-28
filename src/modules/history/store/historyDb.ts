import { done, settle } from '@/lib/platform/objectStore';
import { reportStorageFailure } from '@/lib/platform/storageHealth';
import { accountOwner } from '@/modules/auth/core/accountOwner';
import { fingerprint } from '@/modules/history/sync/revisionVector';

import {
  type Card,
  CARDS,
  dirtyRecord,
  open,
  SYNC,
  type SyncRecord
} from './historyDbCore';
import {
  clearLegacy,
  dropFallback,
  readLegacy,
  writeFallback
} from './historyLegacy';
import { mergeEntries, mergeNewest } from './historyRevision';

export interface OutboxItem {
  card: Card;
  version: number;
  token: number;
}

export interface RemoteCard {
  card: Card;
  version: number;
}

export interface Ack {
  id: number;
  version: number;
  token: number;
}

export async function writeCards(
  puts: Card[],
  owner: string | null = accountOwner()
): Promise<Card[]> {
  const db = await open(owner);
  if (!db) return writeFallback(puts, owner);
  const transaction = db.transaction([CARDS, SYNC], 'readwrite');
  const cards = transaction.objectStore(CARDS);
  const sync = transaction.objectStore(SYNC);
  const merged: Card[] = [];
  for (const card of puts) {
    const existing = cards.get(card.id);
    existing.onsuccess = () => {
      const previous = existing.result as Card | undefined;
      const next = previous ? mergeEntries(card, previous) : card;
      merged.push(next);
      if (previous && fingerprint(previous) === fingerprint(next)) return;
      cards.put(next);
      const record = sync.get(card.id);
      record.onsuccess = () =>
        sync.put(dirtyRecord(card.id, record.result as SyncRecord | undefined));
    };
  }
  await done(transaction);
  return merged;
}

export async function loadCards(): Promise<Card[]> {
  const owner = accountOwner();
  const db = await open(owner);
  if (!db) return readLegacy(owner) ?? [];
  const waiting = await moveFallback(owner);
  const stored = (await settle(
    db.transaction(CARDS).objectStore(CARDS).getAll()
  )) as Card[];
  return waiting.length > 0 ? mergeNewest(waiting, stored) : stored;
}

async function moveFallback(owner: string | null): Promise<Card[]> {
  const cards = readLegacy(owner);
  if (!cards) return [];
  try {
    await writeCards(cards, owner);
    clearLegacy(owner);
    return [];
  } catch (error) {
    reportStorageFailure('Could not move the kept history', error);
    return cards;
  }
}

export async function applyRemoteCards(remote: RemoteCard[]): Promise<Card[]> {
  const db = await open(accountOwner());
  if (!db || remote.length === 0) return [];
  const transaction = db.transaction([CARDS, SYNC], 'readwrite');
  const cards = transaction.objectStore(CARDS);
  const sync = transaction.objectStore(SYNC);
  const changed: Card[] = [];
  for (const { card, version } of remote) {
    const existing = cards.get(card.id);
    const record = sync.get(card.id);
    record.onsuccess = () => {
      const previous = existing.result as Card | undefined;
      const state = record.result as SyncRecord | undefined;
      const next = previous ? mergeEntries(card, previous) : card;
      const differsFromServer = fingerprint(next) !== fingerprint(card);
      if (!previous || fingerprint(previous) !== fingerprint(next)) {
        cards.put(next);
        changed.push(next);
      }
      sync.put({
        id: card.id,
        version,
        dirty: differsFromServer || (state?.dirty ?? false),
        token: (state?.token ?? 0) + (differsFromServer ? 1 : 0)
      });
    };
  }
  await done(transaction);
  return changed;
}

export async function readOutbox(): Promise<OutboxItem[]> {
  const db = await open(accountOwner());
  if (!db) return [];
  const transaction = db.transaction([CARDS, SYNC]);
  const [records, cards] = (await Promise.all([
    settle(transaction.objectStore(SYNC).getAll()),
    settle(transaction.objectStore(CARDS).getAll())
  ])) as [SyncRecord[], Card[]];
  const byId = new Map(cards.map((card) => [card.id, card]));
  return records.flatMap((record) => {
    const card = record.dirty ? byId.get(record.id) : undefined;
    return card ? [{ card, version: record.version, token: record.token }] : [];
  });
}

export async function acknowledgePushed(acks: Ack[]): Promise<void> {
  const db = await open(accountOwner());
  if (!db || acks.length === 0) return;
  const transaction = db.transaction(SYNC, 'readwrite');
  const sync = transaction.objectStore(SYNC);
  for (const ack of acks) {
    const record = sync.get(ack.id);
    record.onsuccess = () => {
      const state = record.result as SyncRecord | undefined;
      if (!state) return;
      sync.put({
        ...state,
        version: ack.version,
        dirty: state.token === ack.token ? false : state.dirty
      });
    };
  }
  await done(transaction);
}

export async function wipeCards(): Promise<void> {
  const owner = accountOwner();
  const db = await open(owner);
  if (db) {
    const transaction = db.transaction([CARDS, SYNC], 'readwrite');
    transaction.objectStore(CARDS).clear();
    transaction.objectStore(SYNC).clear();
    await done(transaction);
  }
  clearLegacy(owner);
}

export async function adoptGuestCards(owner: string): Promise<number> {
  const guest = await open(null);
  const cards = guest
    ? ((await settle(
        guest.transaction(CARDS).objectStore(CARDS).getAll()
      )) as Card[])
    : (readLegacy(null) ?? []);
  if (cards.length === 0) return 0;
  await writeCards(cards, owner);
  if (!guest) {
    dropFallback(new Set(cards.map((card) => card.id)), null);
    return cards.length;
  }
  const transaction = guest.transaction([CARDS, SYNC], 'readwrite');
  for (const { id } of cards) {
    transaction.objectStore(CARDS).delete(id);
    transaction.objectStore(SYNC).delete(id);
  }
  await done(transaction);
  return cards.length;
}
