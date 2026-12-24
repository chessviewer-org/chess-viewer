import assert from 'node:assert/strict';
import { beforeEach, describe, mock, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { syncStorage } from '@/modules/auth/storage/syncStorage';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';
import { closeDatabase } from '@/modules/history/store/historyDbCore';
import {
  migrateLegacyCloud,
  resetSyncCursors,
  storedCursor
} from '@/modules/history/sync/cloudSyncStorage';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';

import '@tests/support/domEnvironment';

const USER = 'u1';
const DONE = `chessviewer-history-migrated:${USER}`;
const DATABASE = `chessviewer-history:${USER}`;

const card = (id: number): ActiveHistoryEntry => ({
  id,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: id,
  lastActiveAt: 1000 + id,
  source: 'manual',
  isFavorite: false
});

let database: FakeIndexedDb;
let cloud: Record<string, unknown> = {};
let asked: string[] = [];

const migrate = () => migrateLegacyCloud(USER, () => true);
const moved = () =>
  (database.rows(DATABASE, 'history') as ActiveHistoryEntry[]).map(
    ({ id, state }) => [id, state ?? 'active']
  );

beforeEach(async () => {
  await closeDatabase(DATABASE);
  await closeDatabase('chessviewer-history:guest');
  database = installFakeIndexedDb();
  localStorage.clear();
  localStorage.setItem('chessviewer-history-partitioned', '1');
  cloud = {};
  asked = [];
  mock.method(syncStorage, 'read', async (key: string) => {
    asked.push(key);
    const value = cloud[key];
    if (value instanceof Error) throw value;
    return value === undefined ? null : { value: JSON.stringify(value) };
  });
});

describe('moving the old cloud history', () => {
  test('reads every part once and keeps the archive archived', async () => {
    cloud = {
      'fen-history': [card(1)],
      'fen-history:1': [card(2)],
      'fen-archive': [
        { ...card(1), archivedAt: 5 },
        { ...card(3), archivedAt: 5 }
      ]
    };
    await migrate();
    assert.deepEqual(moved(), [
      [1, 'active'],
      [2, 'active'],
      [3, 'archived']
    ]);
    assert.deepEqual(asked.sort(), [
      'fen-archive',
      'fen-archive:1',
      'fen-history',
      'fen-history:1',
      'fen-history:2'
    ]);
    await migrate();
    assert.equal(asked.length, 5);
  });

  test('a lost connection never counts as an empty history', async () => {
    cloud = {
      'fen-history': [card(1)],
      'fen-history:1': new Error('offline')
    };
    await assert.rejects(migrate(), { message: 'offline' });
    assert.equal(localStorage.getItem(DONE), null);
    cloud['fen-history:1'] = [card(2)];
    await migrate();
    assert.deepEqual(moved(), [
      [1, 'active'],
      [2, 'active']
    ]);
    assert.equal(localStorage.getItem(DONE), '1');
  });

  test('a single archived card is enough to write', async () => {
    cloud = { 'fen-archive': [{ ...card(3), archivedAt: 5 }] };
    await migrate();
    assert.deepEqual(moved(), [[3, 'archived']]);
  });

  test('an archived copy never replaces a card already on the device', async () => {
    await writeCards([card(3)]);
    assert.equal((await loadCards()).length, 1);
    cloud = {
      'fen-history': 'broken',
      'fen-archive': [{ ...card(3), archivedAt: 5 }]
    };
    await migrate();
    assert.equal(localStorage.getItem(DONE), '1');
    assert.equal(database.databaseNames().includes(DATABASE), false);
  });
});

test('the sync position is per account and falls back to the start', () => {
  const cursor = storedCursor(USER);
  assert.equal(cursor.get(), 0);
  cursor.set(1);
  storedCursor('u2').set(9);
  assert.deepEqual([cursor.get(), storedCursor('u2').get()], [1, 9]);
  const key = `chessviewer-history-cursor:${USER}`;
  for (const broken of ['-1', '1.5', 'x', '']) {
    localStorage.setItem(key, broken);
    assert.equal(cursor.get(), 0, broken);
  }
  localStorage.setItem('other', 'kept');
  resetSyncCursors();
  assert.deepEqual(
    [localStorage.getItem(key), storedCursor('u2').get()],
    [null, 0]
  );
  assert.equal(localStorage.getItem('other'), 'kept');
});
