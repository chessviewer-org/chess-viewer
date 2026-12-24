import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { type ActiveHistoryEntry } from '@/lib/types';
import { loadCards } from '@/modules/history/store/historyDb';
import {
  persistHistory,
  rememberPersisted,
  subscribeHistoryChanges
} from '@/modules/history/store/historyUtils';
import { storedCursor } from '@/modules/history/sync/cloudSyncStorage';
import {
  clearBoardEvaluations,
  clearHistoryData,
  importHistoryBackup,
  loadEvaluationBytes,
  loadHistoryBackup
} from '@/views/settings/components/data/storageData';

import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

import { A, B, entry } from './historyFixtures';

describe('history backup', () => {
  afterEach(restoreStubs);

  function setup() {
    stubGlobal('localStorage', memoryStorage());
    rememberPersisted([]);
  }

  function countChanges() {
    let changes = 0;
    const stop = subscribeHistoryChanges(() => {
      changes += 1;
    });
    return () => {
      stop();
      return changes;
    };
  }

  const ids = (cards: ActiveHistoryEntry[]) =>
    cards.map((card) => card.id).sort((a, b) => a - b);

  test('an empty history produces an empty backup', async () => {
    setup();
    assert.deepEqual(await loadHistoryBackup(), {});
  });

  test('active and archived cards are written to separate keys', async () => {
    setup();
    await persistHistory([
      entry(1, A),
      entry(2, B, { state: 'archived', archivedAt: 5 })
    ]);
    const backup = await loadHistoryBackup();
    assert.deepEqual(Object.keys(backup).sort(), [
      'fen-archive',
      'fen-history'
    ]);
    assert.deepEqual(
      (JSON.parse(backup['fen-history']!) as ActiveHistoryEntry[]).map(
        (card) => card.id
      ),
      [1]
    );
    assert.deepEqual(
      (JSON.parse(backup['fen-archive']!) as ActiveHistoryEntry[]).map(
        (card) => [card.id, card.state]
      ),
      [[2, 'archived']]
    );
  });

  test('a backup without valid cards changes nothing', async () => {
    setup();
    const changes = countChanges();
    await importHistoryBackup({ 'fen-history': 'not json', 'fen-archive': 7 });
    await importHistoryBackup({ 'fen-history': JSON.stringify([{ id: 'x' }]) });
    assert.equal(changes(), 0);
    assert.deepEqual(await loadCards(), []);
  });

  test('imported cards are merged with the history and announced once', async () => {
    setup();
    await persistHistory([entry(1, A)]);
    const changes = countChanges();
    await importHistoryBackup({
      'fen-history': JSON.stringify([entry(2, B)]),
      'fen-archive': JSON.stringify([entry(3, '8/8/8/8/8/8/8/K6k w - - 0 1')])
    });
    assert.equal(changes(), 1);
    const cards = await loadCards();
    assert.deepEqual(ids(cards), [1, 2, 3]);
    assert.equal(cards.find((card) => card.id === 3)?.state, 'archived');
  });

  test('evaluation storage failures resolve to safe defaults', async () => {
    stubGlobal('indexedDB', undefined);
    assert.equal(await loadEvaluationBytes(), 0);
    assert.equal(await clearBoardEvaluations(), undefined);
  });

  test('clearing the history forgets the sync position and is announced', async () => {
    setup();
    await persistHistory([entry(1, A)]);
    storedCursor('u1').set(7);
    const changes = countChanges();
    await clearHistoryData();
    assert.deepEqual(await loadCards(), []);
    assert.equal(storedCursor('u1').get(), 0);
    assert.equal(changes(), 1);
  });
});
