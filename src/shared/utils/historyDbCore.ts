import type { ActiveHistoryEntry } from '@/shared/types';

import { historyOwner } from './historyOwner';
import { logger } from './logger';

export type Card = ActiveHistoryEntry;

export interface SyncRecord {
  id: number;
  version: number;
  dirty: boolean;
  token: number;
}

export const LEGACY_DATABASE = 'chessviewer-history';
export const CURSOR_PREFIX = 'chessviewer-history-cursor:';
export const PARTITION_MARKER = 'chessviewer-history-partitioned';
const VERSION = 2;
export const CARDS = 'history';
export const SYNC = 'sync';
const LEGACY_ARCHIVE_STORE = 'archive';

const databases = new Map<string, Promise<IDBDatabase | null>>();
let partitioned: Promise<void> | null = null;

export function databaseName(owner: string | null): string {
  return `${LEGACY_DATABASE}:${owner ?? 'guest'}`;
}

export function asArchived(entry: Card): Card {
  if (entry.state === 'archived' || entry.state === 'deleted') return entry;
  return {
    ...entry,
    state: 'archived',
    archivedAt: entry.archivedAt ?? entry.lastActiveAt,
    archiveSource: entry.archiveSource ?? 'manual'
  };
}

export function dirtyRecord(id: number, previous?: SyncRecord): SyncRecord {
  return {
    id,
    version: previous?.version ?? 0,
    dirty: true,
    token: (previous?.token ?? 0) + 1
  };
}

function upgrade(request: IDBOpenDBRequest): void {
  const db = request.result;
  const transaction = request.transaction;
  if (!transaction) return;
  if (!db.objectStoreNames.contains(CARDS))
    db.createObjectStore(CARDS, { keyPath: 'id' });
  if (!db.objectStoreNames.contains(SYNC))
    db.createObjectStore(SYNC, { keyPath: 'id' });
  const cards = transaction.objectStore(CARDS);
  const sync = transaction.objectStore(SYNC);
  const existing = cards.getAllKeys();
  existing.onsuccess = () => {
    for (const id of existing.result) sync.put(dirtyRecord(Number(id)));
    if (!db.objectStoreNames.contains(LEGACY_ARCHIVE_STORE)) return;
    const archived = transaction.objectStore(LEGACY_ARCHIVE_STORE).getAll();
    archived.onsuccess = () => {
      const known = new Set(existing.result.map(Number));
      for (const entry of archived.result as Card[]) {
        if (known.has(entry.id)) continue;
        cards.put(asArchived(entry));
        sync.put(dirtyRecord(entry.id));
      }
      db.deleteObjectStore(LEGACY_ARCHIVE_STORE);
    };
  };
}

export function openNamed(name: string): Promise<IDBDatabase | null> {
  const cached = databases.get(name);
  if (cached) return cached;
  const opening = new Promise<IDBDatabase | null>((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(name, VERSION);
    request.onupgradeneeded = () => upgrade(request);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        databases.delete(name);
      };
      resolve(request.result);
    };
  }).then((db) => {
    if (!db) databases.delete(name);
    return db;
  });
  databases.set(name, opening);
  return opening;
}

async function partitionLegacy(): Promise<void> {
  try {
    if (localStorage.getItem(PARTITION_MARKER) !== null) return;
    const { partitionLegacyHistory } = await import('./historyPartition');
    await partitionLegacyHistory();
  } catch (error) {
    logger.error('Legacy history partition failed:', error);
  }
}

export async function open(
  owner: string | null = historyOwner()
): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  partitioned ??= partitionLegacy();
  await partitioned;
  return openNamed(databaseName(owner));
}

export async function closeDatabase(name: string): Promise<void> {
  const db = await databases.get(name);
  db?.close();
  databases.delete(name);
}

export async function hasIndexedDb(): Promise<boolean> {
  return (await open()) !== null;
}

export function settle<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function done(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
