import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import {
  announceHistoryChange,
  latestCards,
  rememberLatestCards,
  subscribeHistoryChanges
} from '@/modules/history/store/historyUtils';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { nextTask, stubGlobal } from '@tests/support/globals';

import {
  api,
  asOwner,
  begin,
  card,
  fake,
  ids,
  mounted,
  newOwner,
  NOW,
  storage
} from './historyOwnerSetup';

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
    modules.owner.setAccountOwner(ownerId);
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
    actSync(() => owner.setAccountOwner(newOwner('b')));
    assert.deepEqual(hook.current.cards, []);
    assert.equal(hook.current.isHydrated, false);
  });

  test('unsaved cards are written to the previous owner database', async () => {
    const a = newOwner('a');
    const { owner, core } = await mountFor(a);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => hook.current.setCards([card(21)]));
    actSync(() => owner.setAccountOwner(newOwner('b')));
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
    actSync(() => owner.setAccountOwner(b));
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(fake.rows(core.databaseName(b), 'history'), []);
    assert.deepEqual(hook.current.cards, []);
  });

  test('an owner passed through in one step keeps every card', async () => {
    const [a, b, c] = [newOwner('a'), newOwner('b'), newOwner('c')];
    const { owner, db, core } = await mountFor(a);
    await db.writeCards([card(31)], b);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => {
      owner.setAccountOwner(b);
      assert.equal(hook.current.hydratedRef.current, false);
      owner.setAccountOwner(c);
    });
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(fake.rows(core.databaseName(b), 'history'), [card(31)]);
    assert.deepEqual(hook.current.cards, []);
  });

  test('the new owner cards are shown after hydration', async () => {
    const a = newOwner('a');
    const b = newOwner('b');
    const { owner, db } = await mountFor(a);
    await db.writeCards([card(31)], b);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => owner.setAccountOwner(b));
    await until(hydrated(hook));
    assert.deepEqual(hook.current.cards, [card(31)]);
  });

  test('switching back shows the first owner cards again', async () => {
    const a = newOwner('a');
    const { owner } = await mountFor(a);
    const hook = mount();
    await until(hydrated(hook));
    actSync(() => hook.current.setCards([card(21)]));
    actSync(() => owner.setAccountOwner(newOwner('b')));
    await until(hydrated(hook));
    await quiet();
    actSync(() => owner.setAccountOwner(a));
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
    actSync(() => owner.setAccountOwner(b));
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
    actSync(() => owner.setAccountOwner(b));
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
    owner.setAccountOwner(b);
    pending[0]?.();
    await until(hydrated(hook));
    await quiet();
    assert.deepEqual(fake.rows(core.databaseName(b), 'history'), []);
  });

  test('latestCards is null after an owner change', async () => {
    const { owner } = await mountFor(newOwner('a'));
    rememberLatestCards([card(61)]);
    assert.deepEqual(latestCards(), [card(61)]);
    owner.setAccountOwner(newOwner('b'));
    assert.equal(latestCards(), null);
  });
});

describe('same-account sync', () => {
  async function mountedStore(ownerId: string) {
    begin();
    const modules = await api();
    modules.owner.setAccountOwner(ownerId);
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
    owner.subscribeAccountOwner((next, previous) =>
      calls.push([next, previous])
    );
    actSync(() => owner.setAccountOwner(a));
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
    const sync = await import('@/modules/history/sync/cloudSync');
    owner.setAccountOwner(null);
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
