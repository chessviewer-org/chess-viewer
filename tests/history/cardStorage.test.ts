import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { setAccountOwner } from '@/modules/auth/core/accountOwner';
import {
  acknowledgePushed,
  adoptGuestCards,
  applyRemoteCards,
  loadCards,
  readOutbox,
  wipeCards,
  writeCards
} from '@/modules/history/store/historyDb';
import { closeDatabase } from '@/modules/history/store/historyDbCore';
import {
  autoArchive,
  changeLifecycle
} from '@/modules/history/store/historyLifecycle';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const DATABASE = 'chessviewer-history:guest';
const DAY = 86_400_000;
const NOW = 1_800_000_000_000;

const card = (
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry => ({
  id,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: 10,
  lastActiveAt: 20,
  source: 'manual',
  isFavorite: false,
  ...extra
});
const ids = (cards: ActiveHistoryEntry[]) =>
  cards.map(({ id }) => id).sort((a, b) => a - b);

let database: FakeIndexedDb;

describe('cards in the browser database', () => {
  beforeEach(async () => {
    await closeDatabase(DATABASE);
    database = installFakeIndexedDb();
    stubGlobal('localStorage', memoryStorage());
    localStorage.setItem('chessviewer-history-partitioned', '1');
  });
  afterEach(restoreStubs);

  test('writing returns every card and sends only what changed', async () => {
    assert.deepEqual(ids(await writeCards([card(1), card(2)], null)), [1, 2]);
    assert.deepEqual(
      (await readOutbox()).map(({ version, token }) => [version, token]),
      [
        [0, 1],
        [0, 1]
      ]
    );
    assert.deepEqual(ids(await writeCards([card(1)], null)), [1]);
    await writeCards([card(2, { lastActiveAt: 30 })], null);
    assert.deepEqual(
      (await readOutbox()).map((item) => [item.card.id, item.token]),
      [
        [1, 1],
        [2, 2]
      ]
    );
  });

  test('a sent card leaves the outbox unless it changed meanwhile', async () => {
    await writeCards([card(1), card(2)], null);
    await acknowledgePushed([
      { id: 1, version: 4, token: 1 },
      { id: 2, version: 5, token: 0 },
      { id: 9, version: 1, token: 1 }
    ]);
    assert.deepEqual(
      (await readOutbox()).map((item) => [item.card.id, item.version]),
      [[2, 5]]
    );
  });

  test('a single sent card is acknowledged too', async () => {
    await writeCards([card(1)], null);
    await acknowledgePushed([{ id: 1, version: 4, token: 1 }]);
    assert.deepEqual(await readOutbox(), []);
  });

  test('cards from the server are saved without being sent back', async () => {
    assert.deepEqual(await applyRemoteCards([]), []);
    const remote = [{ card: card(1), version: 3 }];
    assert.deepEqual(ids(await applyRemoteCards(remote)), [1]);
    assert.deepEqual(await readOutbox(), []);
    assert.deepEqual(await applyRemoteCards(remote), []);
    assert.deepEqual(ids(await loadCards()), [1]);
  });

  test('a newer local card stays and is sent again', async () => {
    await writeCards([card(1, { lastActiveAt: 99 })], null);
    await applyRemoteCards([{ card: card(1), version: 7 }]);
    assert.equal((await loadCards())[0]!.lastActiveAt, 99);
    assert.deepEqual(
      (await readOutbox()).map(({ version, token }) => [version, token]),
      [[7, 2]]
    );
  });

  test('cards of the old storage move over once', async () => {
    localStorage.setItem('fen-history', JSON.stringify([card(1)]));
    localStorage.setItem('fen-archive', JSON.stringify([card(1), card(2)]));
    const loaded = await loadCards();
    assert.deepEqual(ids(loaded), [1, 2]);
    assert.deepEqual(loaded.map(({ id, state }) => [id, state]).sort(), [
      [1, undefined],
      [2, 'archived']
    ]);
    assert.deepEqual(
      ['fen-history', 'fen-archive'].map((key) => localStorage.getItem(key)),
      [null, null]
    );
    assert.deepEqual(ids(await loadCards()), [1, 2]);
  });

  test('account cards kept outside the database return to it', async () => {
    const account = 'chessviewer-history:u2';
    await closeDatabase(account);
    setAccountOwner('u2');
    try {
      const working = indexedDB;
      stubGlobal('indexedDB', undefined);
      await writeCards([card(1)], 'u2');
      assert.notEqual(localStorage.getItem('fen-history:u2'), null);
      stubGlobal('indexedDB', working);
      await writeCards([card(2)], 'u2');
      assert.deepEqual(ids(await loadCards()), [1, 2]);
      assert.equal(database.rows(account, 'history').length, 2);
      assert.deepEqual(
        (await readOutbox()).map((item) => item.card.id),
        [1, 2]
      );
      assert.equal(localStorage.getItem('fen-history:u2'), null);
    } finally {
      setAccountOwner(null);
      await closeDatabase(account);
    }
  });

  test('wiping empties the cards and the outbox', async () => {
    await writeCards([card(1)], null);
    localStorage.setItem('fen-history', JSON.stringify([card(2)]));
    await wipeCards();
    assert.deepEqual([await loadCards(), await readOutbox()], [[], []]);
    assert.deepEqual(database.rows(DATABASE, 'sync'), []);
    assert.equal(localStorage.getItem('fen-history'), null);
  });

  test('a server copy keeps an unsent change waiting', async () => {
    await writeCards([card(1)], null);
    await applyRemoteCards([{ card: card(1), version: 2 }]);
    assert.deepEqual(
      (await readOutbox()).map(({ version, token }) => [version, token]),
      [[2, 1]]
    );
    await applyRemoteCards([{ card: card(5), version: 2 }]);
    assert.deepEqual(database.rows(DATABASE, 'sync').at(-1), {
      id: 5,
      version: 2,
      dirty: false,
      token: 0
    });
  });

  test('guest cards move to the account and leave nothing behind', async () => {
    const account = 'chessviewer-history:u1';
    await closeDatabase(account);
    assert.equal(await adoptGuestCards('u1'), 0);
    await writeCards([card(1), card(2)], null);
    assert.equal(await adoptGuestCards('u1'), 2);
    assert.equal(database.rows(account, 'history').length, 2);
    assert.deepEqual(database.rows(DATABASE, 'history'), []);
    assert.deepEqual(database.rows(DATABASE, 'sync'), []);
    await closeDatabase(account);
  });

  test('without a database the cards live in the old storage', async () => {
    stubGlobal('indexedDB', undefined);
    localStorage.setItem('fen-archive', JSON.stringify([card(3)]));
    await writeCards([card(1)], null);
    assert.deepEqual(ids(await loadCards()), [1, 3]);
    assert.equal(localStorage.getItem('fen-archive'), null);
    assert.deepEqual(await readOutbox(), []);
    assert.deepEqual(
      await applyRemoteCards([{ card: card(8), version: 1 }]),
      []
    );
    await acknowledgePushed([{ id: 1, version: 1, token: 1 }]);
    assert.deepEqual(ids(await loadCards()), [1, 3]);
  });
});

describe('archiving cards', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: NOW }));
  afterEach(() => mock.timers.reset());

  test('old cards are archived by themselves, others untouched', () => {
    const fresh = card(1, { lastActiveAt: NOW - DAY });
    const cards = [fresh, card(2), card(3, { state: 'deleted' })];
    const { cards: next, archivedCount } = autoArchive(cards);
    assert.equal(archivedCount, 1);
    assert.equal(next[0], fresh);
    assert.deepEqual(
      [next[1]!.state, next[1]!.archivedAt, next[1]!.archiveSource],
      ['archived', NOW, 'auto']
    );
    assert.equal(next[2], cards[2]);
    assert.deepEqual(autoArchive([fresh]), {
      cards: [fresh],
      archivedCount: 0
    });
  });

  test('a card can be deleted, archived again and brought back', () => {
    const archived = card(1, {
      state: 'archived',
      archivedAt: 5,
      archiveSource: 'auto'
    });
    const [deleted] = changeLifecycle([archived], [1], 'deleted');
    assert.deepEqual(
      [deleted!.state, deleted!.archivedAt, deleted!.archiveSource],
      ['deleted', 5, 'auto']
    );
    const [again] = changeLifecycle([deleted!], [1], 'archived');
    assert.deepEqual(
      [again!.state, again!.archivedAt, again!.archiveSource],
      ['archived', NOW, 'manual']
    );
    const [active] = changeLifecycle([again!], [1], 'active');
    assert.equal(active!.lastActiveAt, NOW);
    for (const key of ['state', 'archivedAt', 'archiveSource'])
      assert.equal(key in active!, false, key);
    assert.equal(changeLifecycle([active!], [1], 'active')[0], active);
    assert.equal(changeLifecycle([active!], [2], 'deleted')[0], active);
  });
});
