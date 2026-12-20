import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { setHistoryOwner } from '@/modules/history/store/historyOwner';
import {
  latestCards,
  persistHistory,
  preloadCards,
  rememberLatestCards,
  rememberPersisted
} from '@/modules/history/store/historyUtils';

import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

import { A, B, entry } from './historyFixtures';

describe('preloadCards', () => {
  afterEach(() => {
    setHistoryOwner(null);
    restoreStubs();
  });

  async function stored() {
    stubGlobal('localStorage', memoryStorage());
    setHistoryOwner('preload-a');
    setHistoryOwner(null);
    rememberPersisted([]);
    await persistHistory([
      entry(1, A, { lastActiveAt: 10 }),
      entry(2, B, { lastActiveAt: 20 })
    ]);
  }

  test('stored cards are remembered newest first', async () => {
    await stored();
    assert.equal(latestCards(), null);
    await preloadCards();
    assert.deepEqual(
      latestCards()?.map((card) => card.id),
      [2, 1]
    );
  });

  test('cards already in memory are kept without reading storage', async (t) => {
    await stored();
    const known = [entry(9, A)];
    rememberLatestCards(known);
    const reads = t.mock.method(localStorage, 'getItem');
    await preloadCards();
    assert.equal(latestCards(), known);
    assert.equal(reads.mock.callCount(), 0);
  });

  test('a load finishing after an owner change is discarded', async () => {
    await stored();
    const loading = preloadCards();
    setHistoryOwner('preload-b');
    await loading;
    assert.equal(latestCards(), null);
  });
});
