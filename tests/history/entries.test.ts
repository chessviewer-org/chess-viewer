import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import {
  type ActiveHistoryEntry,
  calculateStatus,
  createHistoryEntry,
  partitionByArchiveStatus,
  sortByMostRecent,
  touchEntry
} from '@/lib/history/entries';

const NOW = 1_800_000_000_000;
const WEEK = 604_800_000;
const THIRTY_DAYS = 2_592_000_000;
const NINETY_DAYS = 7_776_000_000;
const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';

const entry = (
  id: number,
  age: number,
  isFavorite = false
): ActiveHistoryEntry => ({
  id,
  fen: FEN,
  createdAt: 1,
  lastActiveAt: NOW - age,
  source: 'manual',
  isFavorite
});
const ids = (entries: ActiveHistoryEntry[]) => entries.map(({ id }) => id);

describe('history cards', () => {
  beforeEach(() => mock.timers.enable({ apis: ['Date'], now: NOW }));
  afterEach(() => mock.timers.reset());

  test('are green for a week, yellow for thirty days, then red', () => {
    const status = (age: number) => calculateStatus(NOW - age);
    assert.deepEqual(
      [0, WEEK - 1, WEEK, THIRTY_DAYS - 1, THIRTY_DAYS].map(status),
      ['green', 'green', 'yellow', 'yellow', 'red']
    );
  });

  test('are archived after ninety days, favourites never', () => {
    const { active, toArchive } = partitionByArchiveStatus([
      entry(1, NINETY_DAYS - 1),
      entry(2, NINETY_DAYS),
      entry(3, NINETY_DAYS * 4, true),
      entry(4, NINETY_DAYS + 1)
    ]);
    assert.deepEqual(
      [ids(active), ids(toArchive)],
      [
        [1, 3],
        [2, 4]
      ]
    );
  });

  test('start now, unfavoured, and name a drag only when there is one', () => {
    const base = {
      id: NOW,
      fen: FEN,
      createdAt: NOW,
      lastActiveAt: NOW,
      isFavorite: false
    };
    assert.deepEqual(createHistoryEntry(FEN, 'export'), {
      ...base,
      source: 'export'
    });
    assert.deepEqual(createHistoryEntry(FEN, 'drag', 'd1'), {
      ...base,
      source: 'drag',
      dragSessionId: 'd1'
    });
  });

  test('using a card only renews its last use', () => {
    const old = entry(1, WEEK, true);
    assert.deepEqual(touchEntry(old), { ...old, lastActiveAt: NOW });
    assert.equal(old.lastActiveAt, NOW - WEEK);
  });

  test('are listed by last use without changing the given list', () => {
    const cards = [entry(1, 20), entry(2, 0), entry(3, 10)];
    assert.deepEqual(ids(sortByMostRecent(cards)), [2, 3, 1]);
    assert.deepEqual(ids(cards), [1, 2, 3]);
  });
});
