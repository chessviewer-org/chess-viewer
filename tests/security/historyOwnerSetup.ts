import { afterEach, mock } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import type { OutboxItem } from '@/modules/history/store/historyDb';
import {
  type SyncServer,
  type SyncStore
} from '@/modules/history/sync/cloudSyncEngine';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

export type Card = ActiveHistoryEntry;

type OwnerListener = (next: string | null, previous: string | null) => void;

interface OwnerModule {
  historyOwner: () => string | null;
  setHistoryOwner: (next: string | null) => void;
  subscribeHistoryOwner: (listener: OwnerListener) => () => void;
}

interface CoreModule {
  databaseName: (owner: string | null) => string;
}

export interface DbModule {
  writeCards: (puts: Card[], owner?: string | null) => Promise<Card[]>;
  loadCards: () => Promise<Card[]>;
  readOutbox: () => Promise<OutboxItem[]>;
  applyRemoteCards: (
    remote: Array<{ card: Card; version: number }>
  ) => Promise<Card[]>;
  acknowledgePushed: (
    acks: Array<{ id: number; version: number; token: number }>
  ) => Promise<void>;
  wipeCards: () => Promise<void>;
  adoptGuestCards: (owner: string) => Promise<number>;
}

export interface PartitionModule {
  partitionLegacyHistory: () => Promise<void>;
}

export interface EngineModule {
  AccountChangedError: new () => Error;
  bindSyncToAccount: (
    store: SyncStore,
    server: SyncServer,
    isCurrent: () => boolean
  ) => { store: SyncStore; server: SyncServer };
}

export interface StorageModule {
  migrateLegacyCloud: (
    userId: string,
    isCurrent: () => boolean
  ) => Promise<void>;
}

const OWNER_MODULE = '@/modules/history/store/historyOwner';

const CORE_MODULE = '@/modules/history/store/historyDbCore';

const DB_MODULE = '@/modules/history/store/historyDb';

export const PARTITION_MODULE = '@/modules/history/store/historyPartition';

export const ENGINE_MODULE = '@/modules/history/sync/cloudSyncEngine';

export const STORAGE_MODULE = '@/modules/history/sync/cloudSyncStorage';

export const LEGACY_DATABASE = 'chessviewer-history';

export const GUEST_DATABASE = 'chessviewer-history:guest';

export const PARTITION_MARKER = 'chessviewer-history-partitioned';

export const CURSOR_PREFIX = 'chessviewer-history-cursor:';

const FEN = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

export const NOW = Date.now();

export let fake: FakeIndexedDb;

let installed = false;

export let storage: Storage;

let ownerApi: OwnerModule | null = null;

let counter = 0;

export const mounted: Array<{ unmount: () => void }> = [];

export function begin({ idb = true, partitioned = true } = {}): void {
  fake = installFakeIndexedDb();
  installed = true;
  stubGlobal('window', undefined);
  if (!idb) stubGlobal('indexedDB', undefined);
  storage = stubGlobal('localStorage', memoryStorage());
  if (partitioned) storage.setItem(PARTITION_MARKER, '1');
}

export async function api() {
  const [owner, core, db] = (await Promise.all([
    import(OWNER_MODULE),
    import(CORE_MODULE),
    import(DB_MODULE)
  ])) as [OwnerModule, CoreModule, DbModule];
  ownerApi = owner;
  return { owner, core, db };
}

export const newOwner = (label: string) => `${label}-${++counter}`;

export function card(id: number, extra: Partial<Card> = {}): Card {
  return {
    id,
    fen: FEN,
    createdAt: id,
    lastActiveAt: NOW + id,
    source: 'manual',
    isFavorite: false,
    ...extra
  };
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  ownerApi?.setHistoryOwner(null);
  ownerApi = null;
  if (installed) fake.shutdown();
  installed = false;
  mock.restoreAll();
  restoreStubs();
});

export async function asOwner<T>(
  owner: string | null,
  read: () => Promise<T>
): Promise<T> {
  ownerApi?.setHistoryOwner(owner);
  return read();
}

export const ids = (cards: Card[]) => cards.map((entry) => entry.id);
