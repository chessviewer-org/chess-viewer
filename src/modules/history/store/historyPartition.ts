import { deleteObjectDatabase } from '@/lib/platform/objectStore';
import { done, settle } from '@/lib/platform/objectStore';

import {
  type Card,
  CARDS,
  closeDatabase,
  CURSOR_PREFIX,
  databaseName,
  dirtyRecord,
  LEGACY_DATABASE,
  openNamed,
  PARTITION_MARKER,
  SYNC,
  type SyncRecord
} from './historyDbCore';

interface LegacyEntry {
  card: Card;
  record: SyncRecord | undefined;
}

function cursorKeys(): string[] {
  return Array.from({ length: localStorage.length }, (_, index) =>
    localStorage.key(index)
  ).filter((key): key is string => key?.startsWith(CURSOR_PREFIX) ?? false);
}

async function readLegacy(db: IDBDatabase): Promise<LegacyEntry[]> {
  const transaction = db.transaction([CARDS, SYNC]);
  const [cards, records] = (await Promise.all([
    settle(transaction.objectStore(CARDS).getAll()),
    settle(transaction.objectStore(SYNC).getAll())
  ])) as [Card[], SyncRecord[]];
  const byId = new Map(records.map((record) => [record.id, record]));
  return cards.map((card) => ({ card, record: byId.get(card.id) }));
}

async function copyInto(
  owner: string | null,
  entries: LegacyEntry[]
): Promise<void> {
  if (entries.length === 0) return;
  const db = await openNamed(databaseName(owner));
  if (!db) throw new Error('History database unavailable');
  const transaction = db.transaction([CARDS, SYNC], 'readwrite');
  const cards = transaction.objectStore(CARDS);
  const sync = transaction.objectStore(SYNC);
  for (const { card, record } of entries) {
    cards.put(card);
    sync.put(record ?? dirtyRecord(card.id));
  }
  await done(transaction);
}

async function removeFromLegacy(
  db: IDBDatabase,
  entries: LegacyEntry[]
): Promise<void> {
  if (entries.length === 0) return;
  const transaction = db.transaction([CARDS, SYNC], 'readwrite');
  for (const { card } of entries) {
    transaction.objectStore(CARDS).delete(card.id);
    transaction.objectStore(SYNC).delete(card.id);
  }
  await done(transaction);
}

export async function partitionLegacyHistory(): Promise<void> {
  const accounts = cursorKeys().map((key) => key.slice(CURSOR_PREFIX.length));
  const legacy = await openNamed(LEGACY_DATABASE);
  if (legacy) {
    const entries = await readLegacy(legacy);
    const toGuest = entries.filter(
      ({ record }) => !record || record.version === 0
    );
    const account = accounts.length === 1 ? accounts[0] : undefined;
    const toAccount = account
      ? entries.filter(({ record }) => record && record.version > 0)
      : [];
    await copyInto(
      null,
      toGuest.map(({ card }) => ({ card, record: undefined }))
    );
    if (account) await copyInto(account, toAccount);
    const moved = [...toGuest, ...toAccount];
    await removeFromLegacy(legacy, moved);
    if (moved.length === entries.length) {
      await closeDatabase(LEGACY_DATABASE);
      await deleteObjectDatabase(LEGACY_DATABASE);
    }
  }
  if (accounts.length > 1)
    for (const key of cursorKeys()) localStorage.removeItem(key);
  localStorage.setItem(PARTITION_MARKER, '1');
}
