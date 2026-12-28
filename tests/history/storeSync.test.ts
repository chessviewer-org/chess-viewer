import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { setAccountOwner } from '@/modules/auth/core/accountOwner';
import { supabase } from '@/modules/auth/core/Supabase';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';
import { closeDatabase } from '@/modules/history/store/historyDbCore';
import { revise } from '@/modules/history/store/historyRevision';
import {
  announceHistoryChange,
  latestCards,
  rememberLatestCards,
  subscribeHistoryChanges
} from '@/modules/history/store/historyUtils';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { nextTask } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const OPENED = Date.now();

const card = (
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry => ({
  id,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: OPENED,
  lastActiveAt: OPENED + id,
  source: 'manual',
  isFavorite: false,
  ...extra
});
const ids = (cards: ActiveHistoryEntry[] | null) => cards?.map(({ id }) => id);
const settle = () =>
  actAsync(async () => {
    for (let turn = 0; turn < 20; turn++) await nextTask();
  });

let heard = 0;
let stop = () => {};
let unmount = () => {};

function open() {
  const h = renderHook(() => useHistoryStore());
  unmount = h.unmount;
  return h;
}

beforeEach(async () => {
  await closeDatabase('chessviewer-history:guest');
  installFakeIndexedDb();
  localStorage.setItem('chessviewer-history-partitioned', '1');
  setAccountOwner('other');
  setAccountOwner(null);
  heard = 0;
  stop = subscribeHistoryChanges(() => void heard++);
});
afterEach(() => {
  unmount();
  stop();
});

test('looks at the cloud when history opens and again after a save', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const looked = t.mock.method(supabase.auth, 'getVerifiedSession', () => null);
  const h = open();
  await settle();
  assert.equal(looked.mock.callCount(), 0);
  t.mock.timers.tick(100);
  await settle();
  t.mock.timers.tick(0);
  await settle();
  assert.equal(looked.mock.callCount(), 1);
  h.current.save([card(1)]);
  await settle();
  t.mock.timers.tick(1500);
  await settle();
  assert.equal(looked.mock.callCount(), 2);
  assert.deepEqual(ids(h.current.cards), [1]);
});

test('stored cards join the ones already on screen', async () => {
  await writeCards([card(2)]);
  rememberLatestCards([card(1)]);
  const h = open();
  await settle();
  assert.deepEqual(ids(h.current.cards), [2, 1]);
});

test('cards that only came from storage are never written back', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  await writeCards([card(1)]);
  const h = open();
  assert.equal(latestCards(), null);
  await settle();
  assert.deepEqual(ids(latestCards()), [1]);
  t.mock.timers.tick(500);
  await settle();
  assert.equal(heard, 0);
  await writeCards([card(2)]);
  announceHistoryChange();
  await settle();
  assert.deepEqual(ids(h.current.cards), [2, 1]);
  t.mock.timers.tick(500);
  await settle();
  assert.equal(heard, 1);
});

test('a newer copy found while saving replaces the one on screen', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const base = revise(card(1));
  await writeCards([base]);
  const h = open();
  await settle();
  const stale = revise({ ...base, title: 'Stale' }, base);
  const newer = revise({ ...stale, title: 'Newer' }, stale);
  await writeCards([newer]);
  actSync(() => h.current.setCards([stale]));
  t.mock.timers.tick(500);
  await settle();
  const [stored] = await loadCards();
  assert.equal(stored!.title, 'Newer');
  assert.equal(h.current.cards[0]!.title, 'Newer');
});

test('switching the account hides the cards until the new ones are read', async () => {
  await writeCards([card(1)]);
  const h = open();
  await settle();
  assert.equal(h.current.isHydrated, true);
  actSync(() => setAccountOwner('other'));
  assert.deepEqual([h.current.isHydrated, h.current.cards], [false, []]);
  await settle();
  assert.deepEqual([h.current.isHydrated, h.current.cards], [true, []]);
});
