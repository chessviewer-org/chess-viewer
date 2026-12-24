import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  api,
  asOwner,
  begin,
  type Card,
  card,
  CURSOR_PREFIX,
  type DbModule,
  fake,
  ids,
  LEGACY_DATABASE,
  newOwner,
  PARTITION_MARKER,
  PARTITION_MODULE,
  type PartitionModule,
  storage
} from './historyOwnerSetup';

describe('without IndexedDB', () => {
  test('guest cards live under the unscoped legacy keys', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    owner.setAccountOwner(null);
    await db.writeCards([card(1)]);
    assert.deepEqual(JSON.parse(storage.getItem('fen-history') ?? 'null'), [
      card(1)
    ]);
  });

  test('account cards live under owner-suffixed keys', async () => {
    begin({ idb: false });
    const { owner, db } = await api();
    const a = newOwner('a');
    owner.setAccountOwner(a);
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
    owner.setAccountOwner(null);
    await db.writeCards([card(1)]);
    owner.setAccountOwner(a);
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
    owner.setAccountOwner(a);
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
    owner.setAccountOwner(null);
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
    owner.setAccountOwner(newOwner('a'));
    assert.deepEqual(await db.loadCards(), []);
    assert.equal(storage.getItem('fen-history'), legacyKey());
  });

  test('the guest imports it once and clears the key', async () => {
    begin();
    const { owner, db } = await api();
    storage.setItem('fen-history', legacyKey());
    owner.setAccountOwner(null);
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
    seedLegacy([card(1), card(3)], [record(1, 0), record(3, 4)]);
    await partitionLegacyHistory();
    assert.deepEqual(ids(await asOwner(null, db.loadCards)), [1]);
    assert.deepEqual(fake.rows(LEGACY_DATABASE, 'history'), [card(3)]);
    assert.deepEqual(fake.rows(LEGACY_DATABASE, 'sync'), [record(3, 4)]);
  });

  test('a card synced only once belongs to the account', async () => {
    const account = newOwner('acc');
    const { db, partitionLegacyHistory } = await partition([account]);
    seedLegacy([card(3)], [record(3, 1)]);
    await partitionLegacyHistory();
    assert.deepEqual(ids(await asOwner(account, db.loadCards)), [3]);
    assert.deepEqual(await asOwner(null, db.loadCards), []);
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
    owner.setAccountOwner(null);
    assert.deepEqual(await db.loadCards(), [card(1)]);
    assert.deepEqual(fake.rows(LEGACY_DATABASE, 'history'), [card(9)]);
  });
});
