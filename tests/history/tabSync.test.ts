import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { setAccountOwner } from '@/modules/auth/core/accountOwner';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';
import { closeDatabase } from '@/modules/history/store/historyDbCore';
import {
  latestCards,
  persistHistory,
  preloadCards,
  reconcileWithStore,
  rememberLatestCards,
  rememberPersisted,
  sameCards,
  subscribeHistoryChanges
} from '@/modules/history/store/historyUtils';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { stubGlobal } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const DATABASE = 'chessviewer-history:guest';
const channels: OtherTabs[] = [];

class OtherTabs extends EventTarget {
  readonly sent: unknown[] = [];
  constructor(readonly name: string) {
    super();
    channels.push(this);
  }
  postMessage(message: unknown) {
    this.sent.push(message);
  }
}

const card = (
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry => ({
  id,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: 10,
  lastActiveAt: 20 + id,
  source: 'manual',
  isFavorite: false,
  ...extra
});
const ids = (cards: ActiveHistoryEntry[] | null) => cards?.map(({ id }) => id);

function switchAccount() {
  setAccountOwner('someone');
  setAccountOwner(null);
}

beforeEach(async () => {
  Object.assign(window, { BroadcastChannel: OtherTabs });
  stubGlobal('BroadcastChannel', OtherTabs);
  await closeDatabase(DATABASE);
  installFakeIndexedDb();
  localStorage.setItem('chessviewer-history-partitioned', '1');
  switchAccount();
});
afterEach(switchAccount);

describe('history between tabs', () => {
  test('a save is announced here and to other tabs until unsubscribed', async () => {
    let heard = 0;
    const stop = subscribeHistoryChanges(() => void heard++);
    await persistHistory([card(1)]);
    assert.deepEqual(
      channels.map(({ name, sent }) => [name, sent]),
      [['chessviewer-history', ['changed']]]
    );
    assert.equal(heard, 1);
    const [tabs] = channels;
    tabs!.dispatchEvent(new Event('message'));
    assert.equal(heard, 2);
    stop();
    tabs!.dispatchEvent(new Event('message'));
    await persistHistory([card(2)]);
    assert.equal(heard, 2);
    assert.equal(channels.length, 1);
  });

  test('an unchanged list is neither written nor announced', async () => {
    let heard = 0;
    await persistHistory([card(1)]);
    const stop = subscribeHistoryChanges(() => void heard++);
    await persistHistory([card(1)]);
    assert.equal(heard, 0);
    stop();
  });

  test('a newer copy from another tab is kept and not written again', async () => {
    const newer = card(1, { lastActiveAt: 99 });
    await writeCards([newer]);
    const merged = { ...newer, revs: {}, updatedAt: 0 };
    await persistHistory([card(1), card(2)]);
    assert.deepEqual(await loadCards(), [merged, card(2)]);
    let heard = 0;
    const stop = subscribeHistoryChanges(() => void heard++);
    await persistHistory([merged, card(2)]);
    assert.equal(heard, 0);
    stop();
  });

  test('only cards changed here win over the stored list', () => {
    const saved = [card(1), card(2)];
    rememberPersisted(saved);
    const edited = card(2, { lastActiveAt: 90 });
    assert.deepEqual(reconcileWithStore([card(1), edited], [card(3)]), [
      edited,
      card(3)
    ]);
  });

  test('switching the account forgets what was saved for the previous one', async () => {
    rememberPersisted([card(1)]);
    rememberLatestCards([card(1)]);
    switchAccount();
    assert.equal(latestCards(), null);
    await persistHistory([card(1)]);
    assert.deepEqual(ids(await loadCards()), [1]);
  });
});

describe('cards loaded ahead of the page', () => {
  test('are sorted, count as saved and never replace newer ones', async () => {
    await writeCards([card(1), card(2)]);
    await preloadCards();
    assert.deepEqual(ids(latestCards()), [2, 1]);
    let heard = 0;
    const stop = subscribeHistoryChanges(() => void heard++);
    await persistHistory([card(1), card(2)]);
    assert.equal(heard, 0);
    stop();
    const shown = [card(7)];
    rememberLatestCards(shown);
    await preloadCards();
    assert.equal(latestCards(), shown);
  });

  test('are dropped when the page got its own or the account changed', async () => {
    await writeCards([card(1)]);
    const shown = [card(7)];
    const late = preloadCards();
    rememberLatestCards(shown);
    await late;
    assert.equal(latestCards(), shown);
    switchAccount();
    const foreign = preloadCards();
    setAccountOwner('someone');
    await foreign;
    assert.equal(latestCards(), null);
  });

  test('are not waited for longer than a quarter of a second', async (t) => {
    const request: { onerror?: () => void } = {};
    stubGlobal('indexedDB', { open: () => request });
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let settled = false;
    const waiting = preloadCards().then(() => (settled = true));
    const turn = () => new Promise((resolve) => setImmediate(resolve));
    t.mock.timers.tick(249);
    await turn();
    assert.equal(settled, false);
    t.mock.timers.tick(1);
    await waiting;
    assert.equal(latestCards(), null);
    request.onerror!();
    await turn();
  });
});

test('lists are the same only with equal cards in the same order', () => {
  const list = [card(1), card(2)];
  assert.equal(sameCards(list, [...list]), true);
  assert.equal(sameCards(list, [card(1), card(2)]), true);
  assert.equal(sameCards(list, [card(1)]), false);
  assert.equal(sameCards([card(1)], list), false);
  assert.equal(sameCards(list, [card(2), card(1)]), false);
  assert.equal(
    sameCards(list, [card(1), card(2, { isFavorite: true })]),
    false
  );
});
