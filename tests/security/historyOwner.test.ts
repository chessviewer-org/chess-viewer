import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  api,
  asOwner,
  begin,
  type Card,
  card,
  fake,
  GUEST_DATABASE,
  ids,
  LEGACY_DATABASE,
  newOwner,
  PARTITION_MARKER,
  storage
} from './historyOwnerSetup';

describe('first open', () => {
  test('partitions the legacy database before the first read when no marker exists', async () => {
    begin({ partitioned: false });
    const { owner, db } = await api();
    fake.seed(LEGACY_DATABASE, 2, {
      history: { keyPath: 'id', rows: [card(1)] },
      sync: { keyPath: 'id', rows: [] }
    });
    owner.setAccountOwner(null);
    assert.deepEqual(await db.loadCards(), [card(1)]);
    assert.notEqual(storage.getItem(PARTITION_MARKER), null);
  });
});

describe('history owner', () => {
  test('starts as guest', async () => {
    begin();
    const { owner } = await api();
    assert.equal(owner.accountOwner(), null);
  });

  test('setting an owner is reported by historyOwner', async () => {
    begin();
    const { owner } = await api();
    owner.setAccountOwner('A');
    assert.equal(owner.accountOwner(), 'A');
  });

  test('listeners receive the next and previous owner before setAccountOwner returns', async () => {
    begin();
    const { owner } = await api();
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeAccountOwner((next, previous) =>
      calls.push([next, previous])
    );
    owner.setAccountOwner('A');
    assert.deepEqual(calls, [['A', null]]);
    owner.setAccountOwner(null);
    assert.deepEqual(calls, [
      ['A', null],
      [null, 'A']
    ]);
  });

  test('setting the same owner calls no listener', async () => {
    begin();
    const { owner } = await api();
    owner.setAccountOwner('A');
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeAccountOwner((next, previous) =>
      calls.push([next, previous])
    );
    owner.setAccountOwner('A');
    assert.deepEqual(calls, []);
  });

  test('setting guest while already guest calls no listener', async () => {
    begin();
    const { owner } = await api();
    const calls: Array<[string | null, string | null]> = [];
    owner.subscribeAccountOwner((next, previous) =>
      calls.push([next, previous])
    );
    owner.setAccountOwner(null);
    assert.deepEqual(calls, []);
  });

  test('an unsubscribed listener is no longer called', async () => {
    begin();
    const { owner } = await api();
    const calls: Array<[string | null, string | null]> = [];
    const unsubscribe = owner.subscribeAccountOwner((next, previous) =>
      calls.push([next, previous])
    );
    unsubscribe();
    owner.setAccountOwner('A');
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
    modules.owner.setAccountOwner(a);
    await modules.db.writeCards([card(1), card(2)]);
    return { ...modules, a };
  }

  test('another account does not see the cards', async () => {
    const { owner, db } = await accountA();
    owner.setAccountOwner(newOwner('b'));
    assert.deepEqual(await db.loadCards(), []);
  });

  test('another account has an empty outbox', async () => {
    const { owner, db } = await accountA();
    owner.setAccountOwner(newOwner('b'));
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('the guest does not see the cards', async () => {
    const { owner, db } = await accountA();
    owner.setAccountOwner(null);
    assert.deepEqual(await db.loadCards(), []);
  });

  test('returning to the account restores its cards', async () => {
    const { owner, db, a } = await accountA();
    owner.setAccountOwner(newOwner('b'));
    owner.setAccountOwner(null);
    owner.setAccountOwner(a);
    assert.deepEqual(await db.loadCards(), [card(1), card(2)]);
  });

  test('returning to the account keeps its dirty outbox', async () => {
    const { owner, db, a } = await accountA();
    owner.setAccountOwner(newOwner('b'));
    owner.setAccountOwner(a);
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
    assert.equal(owner.accountOwner(), target);
  });

  test('wiping one account leaves another account untouched', async () => {
    const { owner, db, a } = await accountA();
    owner.setAccountOwner(newOwner('b'));
    await db.wipeCards();
    assert.deepEqual(await asOwner(a, db.loadCards), [card(1), card(2)]);
  });

  test('wiping the current account empties its cards and outbox', async () => {
    const { owner, db, a } = await accountA();
    owner.setAccountOwner(a);
    await db.wipeCards();
    assert.deepEqual(await db.loadCards(), []);
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('remote cards applied for another account never reach this account', async () => {
    const { owner, db, a } = await accountA();
    owner.setAccountOwner(newOwner('b'));
    await db.applyRemoteCards([{ card: card(9), version: 4 }]);
    assert.deepEqual(ids(await asOwner(a, db.loadCards)), [1, 2]);
  });

  test('acknowledgements for another account never clean this account outbox', async () => {
    const { owner, db, a } = await accountA();
    owner.setAccountOwner(newOwner('b'));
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
    modules.owner.setAccountOwner(null);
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
    owner.setAccountOwner(a);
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
    owner.setAccountOwner(null);
    assert.deepEqual(await db.loadCards(), []);
    assert.deepEqual(await db.readOutbox(), []);
  });

  test('a second account adopts nothing and never sees the cards', async () => {
    const { owner, db } = await guestWith(card(1));
    await db.adoptGuestCards(newOwner('a'));
    const b = newOwner('b');
    assert.equal(await db.adoptGuestCards(b), 0);
    owner.setAccountOwner(b);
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
    owner.setAccountOwner(null);
    await db.writeCards([card(2)]);
    assert.equal(await db.adoptGuestCards(b), 1);
    assert.deepEqual(ids(await asOwner(b, db.loadCards)), [2]);
    assert.deepEqual(ids(await asOwner(a, db.loadCards)), [1]);
  });
});
