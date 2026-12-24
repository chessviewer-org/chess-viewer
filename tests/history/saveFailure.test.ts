import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { logger } from '@/lib/platform/logger';
import { STORAGE_FULL_EVENT } from '@/lib/platform/storageHealth';
import type { ActiveHistoryEntry } from '@/lib/types';
import { loadCards } from '@/modules/history/store/historyDb';
import { closeDatabase } from '@/modules/history/store/historyDbCore';
import {
  persistHistory,
  rememberPersisted
} from '@/modules/history/store/historyUtils';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';

import '@tests/support/domEnvironment';

const DATABASE = 'chessviewer-history:guest';
const card: ActiveHistoryEntry = {
  id: 1,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: 10,
  lastActiveAt: 20,
  source: 'manual',
  isFavorite: false
};

let database: FakeIndexedDb;
let warnings = 0;
const warn = () => void warnings++;

beforeEach(async () => {
  warnings = 0;
  window.addEventListener(STORAGE_FULL_EVENT, warn);
  await closeDatabase(DATABASE);
  database = installFakeIndexedDb();
  localStorage.setItem('chessviewer-history-partitioned', '1');
  rememberPersisted([]);
  assert.deepEqual(await loadCards(), []);
});
afterEach(() => window.removeEventListener(STORAGE_FULL_EVENT, warn));

test('a full disk warns the user and the next save tries the card again', async () => {
  database.failWrites(DATABASE, new DOMException('', 'QuotaExceededError'));
  await persistHistory([card]);
  assert.equal(warnings, 1);
  assert.deepEqual(await loadCards(), []);
  database.failWrites(DATABASE, null);
  await persistHistory([card]);
  assert.deepEqual(await loadCards(), [card]);
  assert.equal(warnings, 1);
});

test('cards that cannot move into a full database are still shown and kept', async () => {
  await persistHistory([card]);
  const kept = JSON.stringify([{ ...card, id: 2 }]);
  localStorage.setItem('fen-history', kept);
  database.failWrites(DATABASE, new DOMException('', 'QuotaExceededError'));
  const shown = await loadCards();
  assert.deepEqual(shown.map(({ id }) => id).sort(), [1, 2]);
  assert.equal(warnings, 1);
  assert.equal(localStorage.getItem('fen-history'), kept);
  database.failWrites(DATABASE, null);
  assert.equal((await loadCards()).length, 2);
  assert.equal(localStorage.getItem('fen-history'), null);
});

test('any other failure is logged without blaming the disk', async (t) => {
  const log = t.mock.method(logger, 'error', () => {});
  const failure = new Error('broken');
  database.failWrites(DATABASE, failure);
  await persistHistory([card]);
  assert.equal(warnings, 0);
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments),
    [['Could not save the history:', failure]]
  );
});
