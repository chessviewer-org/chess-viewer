import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { syncStorage } from '@/modules/auth/storage/syncStorage';
import type { OutboxItem } from '@/modules/history/store/historyDb';
import {
  type PulledCard,
  type PushItem,
  type PushResult,
  syncCards,
  type SyncServer,
  type SyncStore
} from '@/modules/history/sync/cloudSyncEngine';

import {
  api,
  begin,
  card,
  ENGINE_MODULE,
  type EngineModule,
  ids,
  newOwner,
  storage,
  STORAGE_MODULE,
  type StorageModule
} from './historyOwnerSetup';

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
    mock.method(syncStorage, 'read', async (key: string) =>
      key === 'fen-history' ? { value: JSON.stringify([cloudCard]) } : null
    );
    owner.setAccountOwner(userId);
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
    await run().catch(() => {});
    assert.deepEqual(await db.loadCards(), []);
  });

  test('sets no migrated marker when the account changed during the read', async () => {
    const userId = newOwner('u');
    const { run } = await migration(() => false, userId);
    await run().catch(() => {});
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
