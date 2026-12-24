import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { done, settle } from '@/lib/platform/objectStore';
import type { ActiveHistoryEntry } from '@/lib/types';
import {
  CARDS,
  closeDatabase,
  openNamed,
  SYNC
} from '@/modules/history/store/historyDbCore';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';

import '@tests/support/domEnvironment';

const FEN = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
let database: FakeIndexedDb;
let counter = 0;
let name = '';

function card(id: number): ActiveHistoryEntry {
  return {
    id,
    fen: FEN,
    createdAt: id,
    lastActiveAt: 1000 + id,
    source: 'manual',
    isFavorite: false
  };
}

beforeEach(() => {
  database ??= installFakeIndexedDb();
  name = `history-core-${++counter}`;
});

describe('history database upgrade', () => {
  test('moves version 1 archive cards into the card store as archived and marks everything dirty', async () => {
    database.seed(name, 1, {
      [CARDS]: { keyPath: 'id', rows: [card(1)] },
      archive: { keyPath: 'id', rows: [card(1), card(2)] }
    });
    const db = await openNamed(name);
    assert.ok(db);
    assert.equal(db.objectStoreNames.contains('archive'), false);
    assert.equal(db.objectStoreNames.contains(SYNC), true);
    assert.deepEqual(database.rows(name, CARDS), [
      card(1),
      {
        ...card(2),
        state: 'archived',
        archivedAt: 1002,
        archiveSource: 'manual'
      }
    ]);
    assert.deepEqual(database.rows(name, SYNC), [
      { id: 1, version: 0, dirty: true, token: 1 },
      { id: 2, version: 0, dirty: true, token: 1 }
    ]);
    await closeDatabase(name);
  });

  test('a newer database on disk gives no database and the next open tries again', async () => {
    database.seed(name, 9, { [CARDS]: { keyPath: 'id', rows: [] } });
    assert.equal(await openNamed(name), null);
    database.deleteDatabase(name);
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.ok(await openNamed(name));
    await closeDatabase(name);
  });

  test('reopens after the browser closes the connection by itself', async () => {
    const first = await openNamed(name);
    database.dropConnections(name);
    const second = await openNamed(name);
    assert.notEqual(second, first);
    assert.deepEqual(
      await settle(second!.transaction(CARDS).objectStore(CARDS).getAll()),
      []
    );
    await closeDatabase(name);
  });

  test('reopens after another tab replaces the database', async () => {
    const first = await openNamed(name);
    assert.equal(await openNamed(name), first);
    database.deleteDatabase(name);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await openNamed(name);
    assert.ok(second);
    assert.notEqual(second, first);
    await closeDatabase(name);
  });
});

describe('history request helpers', () => {
  test('a failed write rejects both the request and the transaction', async () => {
    const db = (await openNamed(name))!;
    const transaction = db.transaction(CARDS, 'readwrite');
    const request = transaction
      .objectStore(CARDS)
      .put({ ...card(3), broken: () => 0 });
    const results = await Promise.allSettled([
      settle(request),
      done(transaction)
    ]);
    assert.deepEqual(
      results.map((result) => result.status),
      ['rejected', 'rejected']
    );
    assert.deepEqual(database.rows(name, CARDS), []);
    await closeDatabase(name);
  });
});
