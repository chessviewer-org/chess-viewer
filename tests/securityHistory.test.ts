import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';

import { supabase } from '@/auth/core/Supabase';
import { syncStorage } from '@/auth/storage/syncStorage';
import { useHistoryStore } from '@/shared/hooks/useHistoryStore';
import type { ActiveHistoryEntry } from '@/shared/types';
import {
  type PulledCard,
  type PushItem,
  type PushResult,
  syncCards,
  type SyncServer,
  type SyncStore
} from '@/shared/utils/cloudSyncEngine';
import type { OutboxItem } from '@/shared/utils/historyDb';
import {
  announceHistoryChange,
  latestCards,
  rememberLatestCards,
  subscribeHistoryChanges
} from '@/shared/utils/historyUtils';

import { actAsync, actSync, renderHook } from './support/dom';
import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from './support/fakeIndexedDb';
import {
  memoryStorage,
  nextTask,
  restoreStubs,
  stubGlobal
} from './support/globals';

type Card = ActiveHistoryEntry;
type OwnerListener = (next: string | null, previous: string | null) => void;

interface OwnerModule {
  historyOwner: () => string | null;
  setHistoryOwner: (next: string | null) => void;
  subscribeHistoryOwner: (listener: OwnerListener) => () => void;
}

interface CoreModule {
  databaseName: (owner: string | null) => string;
}

interface DbModule {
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

interface PartitionModule {
  partitionLegacyHistory: () => Promise<void>;
}

interface EngineModule {
  AccountChangedError: new () => Error;
  bindSyncToAccount: (
    store: SyncStore,
    server: SyncServer,
    isCurrent: () => boolean
  ) => { store: SyncStore; server: SyncServer };
}

interface StorageModule {
  migrateLegacyCloud: (
    userId: string,
    isCurrent: () => boolean
  ) => Promise<void>;
}

const OWNER_MODULE = '@/shared/utils/historyOwner';
const CORE_MODULE = '@/shared/utils/historyDbCore';
const DB_MODULE = '@/shared/utils/historyDb';
const PARTITION_MODULE = '@/shared/utils/historyPartition';
const ENGINE_MODULE = '@/shared/utils/cloudSyncEngine';
const STORAGE_MODULE = '@/shared/utils/cloudSyncStorage';

const LEGACY_DATABASE = 'chessviewer-history';
const GUEST_DATABASE = 'chessviewer-history:guest';
const PARTITION_MARKER = 'chessviewer-history-partitioned';
const CURSOR_PREFIX = 'chessviewer-history-cursor:';
const FEN = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
const NOW = Date.now();

let fake: FakeIndexedDb;
let storage: Storage;
let ownerApi: OwnerModule | null = null;
let counter = 0;
const mounted: Array<{ unmount: () => void }> = [];

function begin({ idb = true, partitioned = true } = {}): void {
  fake = installFakeIndexedDb();
  stubGlobal('window', undefined);
  if (!idb) stubGlobal('indexedDB', undefined);
  storage = stubGlobal('localStorage', memoryStorage());
  if (partitioned) storage.setItem(PARTITION_MARKER, '1');
}

async function api() {
  const [owner, core, db] = (await Promise.all([
    import(OWNER_MODULE),
    import(CORE_MODULE),
    import(DB_MODULE)
  ])) as [OwnerModule, CoreModule, DbModule];
  ownerApi = owner;
  return { owner, core, db };
}

const newOwner = (label: string) => `${label}-${++counter}`;

function card(id: number, extra: Partial<Card> = {}): Card {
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
  fake.shutdown();
  mock.restoreAll();
  restoreStubs();
});

async function asOwner<T>(
  owner: string | null,
  read: () => Promise<T>
): Promise<T> {
  ownerApi?.setHistoryOwner(owner);
  return read();
}

const ids = (cards: Card[]) => cards.map((entry) => entry.id);

describe('first open', () => {
  test('partitions the legacy database before the first read when no marker exists', async () => {
    begin({ partitioned: false });
    const { owner, db } = await api();
    fake.seed(LEGACY_DATABASE, 2, {
      history: { keyPath: 'id', rows: [card(1)] },
      sync: { keyPath: 'id', rows: [] }
    });
    owner.setHistoryOwner(null);
    assert.deepEqual(await db.loadCards(), [card(1)]);
    assert.notEqual(storage.getItem(PARTITION_MARKER), null);
  });
});

describe('history owner', () => {
  test('starts as guest', async () => {
    begin();
    const { owner } = await api();
    assert.equal(owner.historyOwner(), null);
  });

  test('setting an owner is reported by historyOwner', async () => {
    begin();
    const { owner } = await api();
    owner.setHistoryOwner('A');
    assert.equal(owner.historyOwner(), 'A');
  });

  test('listeners receive the next and previous owner before setHistoryOwner returns', async () => {
    begin();
    const { owner } = await api();
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeHistoryOwner((next, previous) =>
      calls.push([next, previous])
    );
    owner.setHistoryOwner('A');
    assert.deepEqual(calls, [['A', null]]);
    owner.setHistoryOwner(null);
    assert.deepEqual(calls, [
      ['A', null],
      [null, 'A']
    ]);
  });

  test('setting the same owner calls no listener', async () => {
    begin();
    const { owner } = await api();
    owner.setHistoryOwner('A');
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeHistoryOwner((next, previous) =>
      calls.push([next, previous])
    );
    owner.setHistoryOwner('A');
    assert.deepEqual(calls, []);
  });

  test('setting guest while already guest calls no listener', async () => {
    begin();
    const { owner } = await api();
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeHistoryOwner((next, previous) =>
      calls.push([next, previous])
    );
    owner.setHistoryOwner(null);
    assert.deepEqual(calls, []);
  });

  test('an unsubscribed listener is no longer called', async () => {
    begin();
    const { owner } = await api();
    const calls: Array<[string | null, string | null]> = [];
    const unsubscribe = owner.subscribeHistoryOwner((next, previous) =>
      calls.push([next, previous])
    );
    unsubscribe();
    owner.setHistoryOwner('A');
    assert.deepEqual(calls, []);
  });

  test('database names are partitioned by owner', async () => {
    begin();
    const { core } = await api();
    assert.equal(core.databaseName(null), GUEST_DATABASE);
    assert.equal(core.databaseName('abc'), 'chessviewer-history:abc');
  });
});

describe('per-account history databases', () => {
  async function accountA() {
    begin();
    const modules = await api();
    const a = newOwner('a');
    modules.owner.setHistoryOwner(a);
    await modules.db.writeCards([card(1), card(2)]);
    return { ...modules, a };
  }

  test('another account does not see the cards', async () => {
    const { owner, db } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    assert.deepEqual(await db.loadCards(), []);
  });

  test('another account has an empty outbox', async () => {
    const { owner, db } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('the guest does not see the cards', async () => {
    const { owner, db } = await accountA();
    owner.setHistoryOwner(null);
    assert.deepEqual(await db.loadCards(), []);
  });

  test('returning to the account restores its cards', async () => {
    const { owner, db, a } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    owner.setHistoryOwner(null);
    owner.setHistoryOwner(a);
    assert.deepEqual(await db.loadCards(), [card(1), card(2)]);
  });

  test('returning to the account keeps its dirty outbox', async () => {
    const { owner, db, a } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    owner.setHistoryOwner(a);
    assert.deepEqual(await db.readOutbox(), [
      { card: card(1), version: 0, token: 1 },
      { card: card(2), version: 0, token: 1 }
    ]);
  });

  test('an explicit owner argument writes to that owner and not the current one', async () => {
    begin();
    const { owner, db } = await api();
    const target = newOwner('target');
    await db.writeCards([card(3)], target);
    assert.deepEqual(await asOwner(null, db.loadCards), []);
    assert.deepEqual(await asOwner(target, db.loadCards), [card(3)]);
    assert.equal(owner.historyOwner(), target);
  });

  test('wiping one account leaves another account untouched', async () => {
    const { owner, db, a } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    await db.wipeCards();
    assert.deepEqual(await asOwner(a, db.loadCards), [card(1), card(2)]);
  });

  test('wiping the current account empties its cards and outbox', async () => {
    const { owner, db, a } = await accountA();
    owner.setHistoryOwner(a);
    await db.wipeCards();
    assert.deepEqual(await db.loadCards(), []);
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('remote cards applied for another account never reach this account', async () => {
    const { owner, db, a } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    await db.applyRemoteCards([{ card: card(9), version: 4 }]);
    assert.deepEqual(ids(await asOwner(a, db.loadCards)), [1, 2]);
  });

  test('acknowledgements for another account never clean this account outbox', async () => {
    const { owner, db, a } = await accountA();
    owner.setHistoryOwner(newOwner('b'));
    await db.acknowledgePushed([{ id: 1, version: 5, token: 1 }]);
    assert.deepEqual(await asOwner(a, db.readOutbox), [
      { card: card(1), version: 0, token: 1 },
      { card: card(2), version: 0, token: 1 }
    ]);
  });
});

describe('adopting guest cards', () => {
  async function guestWith(...cards: Card[]) {
    begin();
    const modules = await api();
    modules.owner.setHistoryOwner(null);
    await modules.db.writeCards(cards);
    return modules;
  }

  test('returns the number of moved cards', async () => {
    const { db } = await guestWith(card(1), card(2), card(3));
    assert.equal(await db.adoptGuestCards(newOwner('a')), 3);
  });

  test('the account receives the guest cards in its outbox', async () => {
    const { owner, db } = await guestWith(card(1));
    const a = newOwner('a');
    await db.adoptGuestCards(a);
    owner.setHistoryOwner(a);
    assert.deepEqual(await db.loadCards(), [card(1)]);
    const outbox = await db.readOutbox();
    assert.deepEqual(
      outbox.map((item) => [item.card, item.version]),
      [[card(1), 0]]
    );
  });

  test('the guest database is empty afterwards', async () => {
    const { owner, db } = await guestWith(card(1));
    await db.adoptGuestCards(newOwner('a'));
    owner.setHistoryOwner(null);
    assert.deepEqual(await db.loadCards(), []);
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('a second account adopts nothing and never sees the cards', async () => {
    const { owner, db } = await guestWith(card(1));
    await db.adoptGuestCards(newOwner('a'));
    const b = newOwner('b');
    assert.equal(await db.adoptGuestCards(b), 0);
    owner.setHistoryOwner(b);
    assert.deepEqual(await db.loadCards(), []);
  });

  test('adopting an empty guest database returns zero', async () => {
    const { db } = await guestWith();
    assert.equal(await db.adoptGuestCards(newOwner('a')), 0);
  });

  test('a card created as guest after sign-out is adopted by the next account only', async () => {
    const { owner, db } = await guestWith(card(1));
    const a = newOwner('a');
    const b = newOwner('b');
    await db.adoptGuestCards(a);
    owner.setHistoryOwner(null);
    await db.writeCards([card(2)]);
    assert.equal(await db.adoptGuestCards(b), 1);
    assert.deepEqual(ids(await asOwner(b, db.loadCards)), [2]);
    assert.deepEqual(ids(await asOwner(a, db.loadCards)), [1]);
  });
});

describe('without IndexedDB', () => {
  test('guest cards live under the unscoped legacy keys', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    owner.setHistoryOwner(null);
    await db.writeCards([card(1)]);
    assert.deepEqual(JSON.parse(storage.getItem('fen-history') ?? 'null'), [
      card(1)
    ]);
  });

  test('account cards live under owner-suffixed keys', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    const a = newOwner('a');
    owner.setHistoryOwner(a);
    await db.writeCards([card(2)]);
    assert.deepEqual(
      JSON.parse(storage.getItem(`fen-history:${a}`) ?? 'null'),
      [card(2)]
    );
    assert.equal(storage.getItem('fen-history'), null);
  });

  test('accounts and guest do not see each other', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    const a = newOwner('a');
    const b = newOwner('b');
    owner.setHistoryOwner(null);
    await db.writeCards([card(1)]);
    owner.setHistoryOwner(a);
    await db.writeCards([card(2)]);
    assert.deepEqual(await asOwner(a, db.loadCards), [card(2)]);
    assert.deepEqual(await asOwner(b, db.loadCards), []);
    assert.deepEqual(await asOwner(null, db.loadCards), [card(1)]);
  });

  test('an account reads its archived cards as archived', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    const a = newOwner('a');
    storage.setItem(`fen-archive:${a}`, JSON.stringify([card(4)]));
    storage.setItem('fen-archive', JSON.stringify([card(5)]));
    owner.setHistoryOwner(a);
    assert.deepEqual(await db.loadCards(), [
      {
        ...card(4),
        state: 'archived',
        archivedAt: card(4).lastActiveAt,
        archiveSource: 'manual'
      }
    ]);
  });

  test('adopting moves guest cards to the account keys', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    const a = newOwner('a');
    owner.setHistoryOwner(null);
    await db.writeCards([card(1), card(2)]);
    assert.equal(await db.adoptGuestCards(a), 2);
    assert.deepEqual(await asOwner(a, db.loadCards), [card(1), card(2)]);
    assert.deepEqual(await asOwner(null, db.loadCards), []);
  });
});

describe('importing the old fen-history key', () => {
  const legacyKey = () => JSON.stringify([card(7)]);

  test('an account never imports it and leaves it in place', async () => {
    begin();
    const { owner, db } = await api();
    storage.setItem('fen-history', legacyKey());
    owner.setHistoryOwner(newOwner('a'));
    assert.deepEqual(await db.loadCards(), []);
    assert.equal(storage.getItem('fen-history'), legacyKey());
  });

  test('the guest imports it once and clears the key', async () => {
    begin();
    const { owner, db } = await api();
    storage.setItem('fen-history', legacyKey());
    owner.setHistoryOwner(null);
    assert.deepEqual(await db.loadCards(), [card(7)]);
    assert.equal(storage.getItem('fen-history'), null);
  });
});

describe('legacy database partition', () => {
  const record = (id: number, version: number, dirty = false, token = 1) => ({
    id,
    version,
    dirty,
    token
  });

  function seedLegacy(
    cards: Card[],
    records: Array<ReturnType<typeof record>>
  ) {
    fake.seed(LEGACY_DATABASE, 2, {
      history: { keyPath: 'id', rows: cards },
      sync: { keyPath: 'id', rows: records }
    });
  }

  async function partition(accounts: string[]) {
    begin({ partitioned: false });
    for (const account of accounts)
      storage.setItem(`${CURSOR_PREFIX}${account}`, '5');
    const modules = await api();
    const { partitionLegacyHistory } = (await import(
      PARTITION_MODULE
    )) as PartitionModule;
    return { ...modules, partitionLegacyHistory };
  }

  const outboxIds = async (db: DbModule) =>
    ids((await db.readOutbox()).map((item) => item.card));

  test('with no known account, unsynced cards go to the guest as dirty', async () => {
    const { db, partitionLegacyHistory } = await partition([]);
    seedLegacy([card(1), card(2)], [record(2, 0, true, 3)]);
    await partitionLegacyHistory();
    assert.deepEqual(ids(await asOwner(null, db.loadCards)), [1, 2]);
    assert.deepEqual(await outboxIds(db), [1, 2]);
  });

  test('with no known account, synced cards stay unread in the legacy database', async () => {
    const { db, partitionLegacyHistory } = await partition([]);
    seedLegacy([card(1), card(3)], [record(3, 4)]);
    await partitionLegacyHistory();
    assert.deepEqual(ids(await asOwner(null, db.loadCards)), [1]);
    assert.deepEqual(fake.rows(LEGACY_DATABASE, 'history'), [card(3)]);
  });

  test('with one known account, synced cards move to it with their record', async () => {
    const account = newOwner('acc');
    const { core, db, partitionLegacyHistory } = await partition([account]);
    seedLegacy(
      [card(1), card(2), card(3)],
      [record(2, 0, true), record(3, 4, false, 2)]
    );
    await partitionLegacyHistory();
    assert.deepEqual(fake.rows(core.databaseName(account), 'sync'), [
      record(3, 4, false, 2)
    ]);
    assert.deepEqual(ids(await asOwner(account, db.loadCards)), [3]);
  });

  test('with one known account, unsynced cards go to the guest', async () => {
    const account = newOwner('acc');
    const { db, partitionLegacyHistory } = await partition([account]);
    seedLegacy(
      [card(1), card(2), card(3)],
      [record(2, 0, true), record(3, 4, false, 2)]
    );
    await partitionLegacyHistory();
    assert.deepEqual(ids(await asOwner(null, db.loadCards)), [1, 2]);
  });

  test('with one known account, its cursor is kept', async () => {
    const account = newOwner('acc');
    const { partitionLegacyHistory } = await partition([account]);
    seedLegacy([card(3)], [record(3, 4)]);
    await partitionLegacyHistory();
    assert.equal(storage.getItem(`${CURSOR_PREFIX}${account}`), '5');
  });

  test('with one known account, the emptied legacy database is deleted', async () => {
    const { partitionLegacyHistory } = await partition([newOwner('acc')]);
    seedLegacy([card(1), card(3)], [record(3, 4)]);
    await partitionLegacyHistory();
    assert.equal(fake.databaseNames().includes(LEGACY_DATABASE), false);
  });

  test('with two known accounts, synced cards stay unreadable to both', async () => {
    const first = newOwner('first');
    const second = newOwner('second');
    const { db, partitionLegacyHistory } = await partition([first, second]);
    seedLegacy([card(1), card(3)], [record(3, 4)]);
    await partitionLegacyHistory();
    assert.deepEqual(await asOwner(first, db.loadCards), []);
    assert.deepEqual(await asOwner(second, db.loadCards), []);
    assert.deepEqual(fake.rows(LEGACY_DATABASE, 'history'), [card(3)]);
  });

  test('with two known accounts, unsynced cards go to the guest', async () => {
    const { db, partitionLegacyHistory } = await partition([
      newOwner('first'),
      newOwner('second')
    ]);
    seedLegacy([card(1), card(3)], [record(3, 4)]);
    await partitionLegacyHistory();
    assert.deepEqual(ids(await asOwner(null, db.loadCards)), [1]);
  });

  test('with two known accounts, every cursor is removed', async () => {
    const { partitionLegacyHistory } = await partition([
      newOwner('first'),
      newOwner('second')
    ]);
    storage.setItem('unrelated', 'kept');
    seedLegacy([card(3)], [record(3, 4)]);
    await partitionLegacyHistory();
    const cursors = Array.from({ length: storage.length }, (_, index) =>
      storage.key(index)
    ).filter((key) => key?.startsWith(CURSOR_PREFIX));
    assert.deepEqual(cursors, []);
    assert.equal(storage.getItem('unrelated'), 'kept');
  });

  test('a legacy database holding only unsynced cards is deleted', async () => {
    const { partitionLegacyHistory } = await partition([]);
    seedLegacy([card(1)], []);
    await partitionLegacyHistory();
    assert.equal(fake.databaseNames().includes(LEGACY_DATABASE), false);
  });

  test('records the partition marker when done', async () => {
    const { partitionLegacyHistory } = await partition([]);
    seedLegacy([card(1)], []);
    await partitionLegacyHistory();
    assert.notEqual(storage.getItem(PARTITION_MARKER), null);
  });

  test('a marked installation never reads the legacy database again', async () => {
    const { owner, db, partitionLegacyHistory } = await partition([]);
    seedLegacy([card(1)], []);
    await partitionLegacyHistory();
    seedLegacy([card(9)], []);
    owner.setHistoryOwner(null);
    assert.deepEqual(await db.loadCards(), [card(1)]);
    assert.deepEqual(fake.rows(LEGACY_DATABASE, 'history'), [card(9)]);
  });
});

describe('account-bound sync', () => {
  const pulled: PulledCard = { card: card(1), version: 2, seq: 7 };
  const queued: OutboxItem = { card: card(2), version: 1, token: 3 };

  function harness(isCurrent: (calls: string[]) => boolean = () => true) {
    const calls: string[] = [];
    let cursor = 0;
    let outboxReads = 0;
    const store: SyncStore = {
      outbox: async () => {
        calls.push('outbox');
        return outboxReads++ === 0 ? [queued] : [];
      },
      applyRemote: async (cards) => {
        calls.push('applyRemote');
        return cards.map((remote) => remote.card);
      },
      acknowledge: async () => {
        calls.push('acknowledge');
      }
    };
    const server: SyncServer = {
      pull: async () => {
        calls.push('pull');
        return calls.filter((call) => call === 'pull').length === 1
          ? [pulled]
          : [];
      },
      push: async (items: PushItem[]): Promise<PushResult[]> => {
        calls.push('push');
        return items.map((item) => ({
          id: item.id,
          status: 'ok',
          version: item.base + 1,
          card: null
        }));
      }
    };
    const sync = { get: () => cursor, set: (seq: number) => (cursor = seq) };
    return {
      calls,
      store,
      server,
      sync,
      isCurrent: () => isCurrent(calls),
      cursor: () => cursor
    };
  }

  const bound = async (state: ReturnType<typeof harness>) => {
    const { bindSyncToAccount } = (await import(ENGINE_MODULE)) as EngineModule;
    return bindSyncToAccount(state.store, state.server, state.isCurrent);
  };

  const errorClass = async () =>
    ((await import(ENGINE_MODULE)) as EngineModule).AccountChangedError;

  test('an account change before the pulled cards are applied stops the sync', async () => {
    let flipped = false;
    const state = harness(() => !flipped);
    const pull = state.server.pull;
    state.server.pull = async (since, limit) => {
      const page = await pull(since, limit);
      flipped = true;
      return page;
    };
    const { store, server } = await bound(state);
    const AccountChangedError = await errorClass();
    await assert.rejects(
      syncCards(store, server, state.sync),
      AccountChangedError
    );
    assert.deepEqual(state.calls, ['pull']);
    assert.equal(state.cursor(), 0);
  });

  test('an account change after applying and before pushing never pushes', async () => {
    let flipped = false;
    const state = harness(() => !flipped);
    const applyRemote = state.store.applyRemote;
    state.store.applyRemote = async (cards) => {
      const changed = await applyRemote(cards);
      flipped = true;
      return changed;
    };
    const { store, server } = await bound(state);
    const AccountChangedError = await errorClass();
    await assert.rejects(
      syncCards(store, server, state.sync),
      AccountChangedError
    );
    assert.deepEqual(state.calls, ['pull', 'applyRemote']);
  });

  test('an account change while reading the outbox never pushes', async () => {
    let flipped = false;
    const state = harness(() => !flipped);
    const outbox = state.store.outbox;
    state.store.outbox = async () => {
      const items = await outbox();
      flipped = true;
      return items;
    };
    const { store, server } = await bound(state);
    const AccountChangedError = await errorClass();
    await assert.rejects(
      syncCards(store, server, state.sync),
      AccountChangedError
    );
    assert.deepEqual(state.calls, ['pull', 'applyRemote', 'outbox']);
  });

  test('checks the account synchronously right before every delegated call', async () => {
    const state = harness((calls) => {
      calls.push('current');
      return true;
    });
    const { store, server } = await bound(state);
    await syncCards(store, server, state.sync);
    assert.deepEqual(state.calls, [
      'current',
      'pull',
      'current',
      'applyRemote',
      'current',
      'outbox',
      'current',
      'push',
      'current',
      'acknowledge',
      'current',
      'applyRemote',
      'current',
      'outbox'
    ]);
  });

  test('with the same account the bound sync behaves exactly like the unbound one', async () => {
    const plain = harness();
    const unboundResult = await syncCards(
      plain.store,
      plain.server,
      plain.sync
    );
    const wrapped = harness();
    const { store, server } = await bound(wrapped);
    const boundResult = await syncCards(store, server, wrapped.sync);
    assert.deepEqual(unboundResult, [card(1)]);
    assert.deepEqual(boundResult, unboundResult);
    assert.deepEqual(wrapped.calls, plain.calls);
    assert.equal(wrapped.cursor(), 7);
    assert.equal(plain.cursor(), 7);
  });
});

describe('legacy cloud migration guard', () => {
  const cloudCard = card(11);

  async function migration(isCurrent: () => boolean, userId: string) {
    begin();
    const { owner, db } = await api();
    const { migrateLegacyCloud } = (await import(
      STORAGE_MODULE
    )) as StorageModule;
    mock.method(syncStorage, 'get', async (key: string) =>
      key === 'fen-history' ? { value: JSON.stringify([cloudCard]) } : null
    );
    owner.setHistoryOwner(userId);
    return { db, run: () => migrateLegacyCloud(userId, isCurrent) };
  }

  test('rejects with AccountChangedError when the account changed during the read', async () => {
    const { run } = await migration(() => false, newOwner('u'));
    const { AccountChangedError } = (await import(
      ENGINE_MODULE
    )) as EngineModule;
    await assert.rejects(run(), AccountChangedError);
  });

  test('writes no cards when the account changed during the read', async () => {
    const userId = newOwner('u');
    const { db, run } = await migration(() => false, userId);
    await run().catch(() => undefined);
    assert.deepEqual(await db.loadCards(), []);
  });

  test('sets no migrated marker when the account changed during the read', async () => {
    const userId = newOwner('u');
    const { run } = await migration(() => false, userId);
    await run().catch(() => undefined);
    assert.equal(
      storage.getItem(`chessviewer-history-migrated:${userId}`),
      null
    );
  });

  test('the same account migrates the cards and sets the marker', async () => {
    const userId = newOwner('u');
    const { db, run } = await migration(() => true, userId);
    await run();
    assert.deepEqual(ids(await db.loadCards()), [11]);
    assert.equal(
      storage.getItem(`chessviewer-history-migrated:${userId}`),
      '1'
    );
  });
});

describe('history store across owners', () => {
  async function until(condition: () => boolean): Promise<void> {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (condition()) return;
      await actAsync(() => nextTask());
    }
    assert.fail('the history store did not settle');
  }

  async function mountFor(ownerId: string | null) {
    begin();
    const modules = await api();
    modules.owner.setHistoryOwner(ownerId);
    return modules;
  }

  function mount() {
    const hook = renderHook(() => useHistoryStore());
    mounted.push(hook);
    return hook;
  }

  const hydrated = (hook: ReturnType<typeof mount>) => () =>
    hook.current.isHydrated;

  async function quiet(): Promise<void> {
    for (let tick = 0; tick < 5; tick++) await actAsync(() => nextTask());
  }

  test('an owner change empties the cards and drops hydration at once', async () => {
    const a = newOwner('a');
    const { owner } = await mountFor(a);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => hook.current.setCards([card(21)]));
    assert.deepEqual(ids(hook.current.cards), [21]);
    actSync(() => owner.setHistoryOwner(newOwner('b')));
    assert.deepEqual(hook.current.cards, []);
    assert.equal(hook.current.isHydrated, false);
  });

  test('unsaved cards are written to the previous owner database', async () => {
    const a = newOwner('a');
    const { owner, core } = await mountFor(a);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => hook.current.setCards([card(21)]));
    actSync(() => owner.setHistoryOwner(newOwner('b')));
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(fake.rows(core.databaseName(a), 'history'), [card(21)]);
  });

  test('unsaved cards never enter the new owner database or state', async () => {
    const a = newOwner('a');
    const b = newOwner('b');
    const { owner, core } = await mountFor(a);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => hook.current.setCards([card(21)]));
    actSync(() => owner.setHistoryOwner(b));
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(fake.rows(core.databaseName(b), 'history'), []);
    assert.deepEqual(hook.current.cards, []);
  });

  test('the new owner cards are shown after hydration', async () => {
    const a = newOwner('a');
    const b = newOwner('b');
    const { owner, db } = await mountFor(a);
    await db.writeCards([card(31)], b);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => owner.setHistoryOwner(b));
    await until(hydrated(hook));
    assert.deepEqual(hook.current.cards, [card(31)]);
  });

  test('switching back shows the first owner cards again', async () => {
    const a = newOwner('a');
    const { owner } = await mountFor(a);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => hook.current.setCards([card(21)]));
    actSync(() => owner.setHistoryOwner(newOwner('b')));
    await until(hydrated(hook));
    await quiet();
    actSync(() => owner.setHistoryOwner(a));
    await until(hydrated(hook));
    assert.deepEqual(hook.current.cards, [card(21)]);
  });

  test('an in-flight load for the previous owner never enters state', async () => {
    const a = newOwner('a');
    const b = newOwner('b');
    const { owner, db } = await mountFor(a);
    await db.writeCards([card(41)], a);
    await db.writeCards([card(42)], b);
    const hook = mount();
    actSync(() => owner.setHistoryOwner(b));
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(hook.current.cards, [card(42)]);
  });

  test('an in-flight save for the previous owner never enters state', async () => {
    const a = newOwner('a');
    const b = newOwner('b');
    const { owner, db } = await mountFor(a);
    await db.writeCards(
      [card(51, { createdAt: 1, lastActiveAt: NOW + 900 })],
      a
    );
    const hook = mount();
    await until(hydrated(hook));
    actSync(() =>
      hook.current.save([card(51, { createdAt: 5, lastActiveAt: NOW + 5 })])
    );
    actSync(() => owner.setHistoryOwner(b));
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(hook.current.cards, []);
  });

  test('a pending save timer from the previous owner never writes to the new owner', async () => {
    const a = newOwner('a');
    const b = newOwner('b');
    const { owner, core } = await mountFor(a);
    const realSetTimeout = globalThis.setTimeout;
    const pending: Array<() => void> = [];
    stubGlobal(
      'setTimeout',
      (callback: () => void, delay?: number, ...rest: unknown[]) => {
        if (delay === 500) {
          pending.push(callback);
          return 0;
        }
        return realSetTimeout(callback, delay, ...rest);
      }
    );
    const hook = mount();
    await until(hydrated(hook));
    pending.length = 0;
    actSync(() => hook.current.setCards([card(81)]));
    assert.equal(pending.length, 1);
    owner.setHistoryOwner(b);
    pending[0]?.();
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(fake.rows(core.databaseName(b), 'history'), []);
  });

  test('latestCards is null after an owner change', async () => {
    const { owner } = await mountFor(newOwner('a'));
    rememberLatestCards([card(61)]);
    assert.deepEqual(latestCards(), [card(61)]);
    owner.setHistoryOwner(newOwner('b'));
    assert.equal(latestCards(), null);
  });
});

describe('same-account sync', () => {
  async function mountedStore(ownerId: string) {
    begin();
    const modules = await api();
    modules.owner.setHistoryOwner(ownerId);
    const hook = renderHook(() => useHistoryStore());
    mounted.push(hook);
    for (let attempt = 0; attempt < 100 && !hook.current.isHydrated; attempt++)
      await actAsync(() => nextTask());
    assert.equal(hook.current.isHydrated, true);
    return { ...modules, hook };
  }

  test('a card written straight to the store and announced is shown exactly once', async () => {
    const a = newOwner('a');
    const { db, hook } = await mountedStore(a);
    await db.writeCards([card(71)]);
    await actAsync(async () => announceHistoryChange());
    await actAsync(() => nextTask());
    await actAsync(() => nextTask());
    assert.deepEqual(hook.current.cards, [card(71)]);
  });

  test('every announcement reaches a subscriber exactly once', async () => {
    begin();
    let calls = 0;
    const unsubscribe = subscribeHistoryChanges(() => calls++);
    announceHistoryChange();
    assert.equal(calls, 1);
    announceHistoryChange();
    assert.equal(calls, 2);
    unsubscribe();
    announceHistoryChange();
    assert.equal(calls, 2);
  });

  test('setting the same owner neither notifies nor resets the mounted store', async () => {
    const a = newOwner('a');
    const { owner, db, hook } = await mountedStore(a);
    await db.writeCards([card(71)]);
    await actAsync(async () => announceHistoryChange());
    await actAsync(() => nextTask());
    await actAsync(() => nextTask());
    const before = hook.current.cards;
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeHistoryOwner((next, previous) =>
      calls.push([next, previous])
    );
    actSync(() => owner.setHistoryOwner(a));
    assert.deepEqual(calls, []);
    assert.equal(hook.current.cards, before);
    assert.equal(hook.current.isHydrated, true);
  });
});

describe('cloud sync without IndexedDB', () => {
  test('guest fallback cards are adopted under the signed-in account keys', async () => {
    begin({ idb: false });
    mock.method(console, 'error', () => {});
    mock.method(console, 'warn', () => {});
    const { owner, db } = await api();
    const sync = (await import('@/shared/utils/cloudSync')) as {
      runCloudSync: () => Promise<void>;
    };
    owner.setHistoryOwner(null);
    await db.writeCards([card(91)]);
    mock.method(globalThis, 'fetch', async (url: string) =>
      String(url).includes('grant_type=password')
        ? new Response(
            JSON.stringify({
              access_token: `h.${Buffer.from(
                JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })
              ).toString('base64url')}.s`,
              token_type: 'bearer',
              expires_in: 3600,
              refresh_token: 'refresh',
              user: {
                id: 'cloud-user',
                created_at: '2026-01-01T00:00:00Z',
                app_metadata: {},
                user_metadata: {}
              }
            })
          )
        : new Response('[]')
    );
    try {
      await supabase.auth.signInWithPassword({
        email: 'a@b.test',
        password: 'pw'
      });
      await sync.runCloudSync();
      assert.deepEqual(
        JSON.parse(storage.getItem('fen-history:cloud-user') ?? 'null'),
        [card(91)]
      );
      assert.deepEqual(await asOwner(null, db.loadCards), []);
    } finally {
      await supabase.auth.signOut();
    }
  });
});
