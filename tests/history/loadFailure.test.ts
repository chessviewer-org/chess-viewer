import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { logger } from '@/lib/platform/logger';
import type { ActiveHistoryEntry } from '@/lib/types';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';

import { actAsync, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { nextTask } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const DATABASE = 'chessviewer-history:guest';
const MARKER = 'chessviewer-history-partitioned';
const card: ActiveHistoryEntry = {
  id: 1,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: Date.now(),
  lastActiveAt: Date.now(),
  source: 'manual',
  isFavorite: false
};

const settle = () =>
  actAsync(async () => {
    for (let turn = 0; turn < 10; turn++) await nextTask();
  });

const database = installFakeIndexedDb();
let unmount = () => {};
afterEach(() => unmount());

test('a failed move of the oldest data is logged and history still opens', async (t) => {
  const log = t.mock.method(logger, 'error', () => {});
  const failure = new Error('denied');
  const read = localStorage.getItem.bind(localStorage);
  t.mock.method(localStorage, 'getItem', (key: string) => {
    if (key === MARKER) throw failure;
    return read(key);
  });
  assert.deepEqual(await loadCards(), []);
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments),
    [['Legacy history partition failed:', failure]]
  );
});

test('a history that cannot be read is tried again, ever more slowly', async (t) => {
  await writeCards([card]);
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const log = t.mock.method(logger, 'error', () => {});
  database.failReads(DATABASE, new Error('busy'));
  const h = renderHook(() => useHistoryStore());
  unmount = h.unmount;
  await settle();
  assert.deepEqual([h.current.isHydrated, log.mock.callCount()], [false, 1]);
  const delays = [1000, 2000, 4000, 8000, 16_000, 30_000, 30_000];
  for (const [index, delay] of delays.entries()) {
    t.mock.timers.tick(delay - 1);
    await settle();
    assert.equal(log.mock.callCount(), index + 1, `before ${delay}`);
    t.mock.timers.tick(1);
    await settle();
    assert.equal(log.mock.callCount(), index + 2, `after ${delay}`);
  }
  database.failReads(DATABASE, null);
  t.mock.timers.tick(30_000);
  await settle();
  assert.equal(h.current.isHydrated, true);
  assert.deepEqual(
    h.current.cards.map(({ id }) => id),
    [1]
  );
});

test('leaving the page stops the retries', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const log = t.mock.method(logger, 'error', () => {});
  database.failReads(DATABASE, new Error('busy'));
  const h = renderHook(() => useHistoryStore());
  await settle();
  const seen = log.mock.callCount();
  h.unmount();
  t.mock.timers.tick(60_000);
  await settle();
  assert.equal(log.mock.callCount(), seen);
  database.failReads(DATABASE, null);
});
