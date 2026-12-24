import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  collectTags,
  filterHistory
} from '@/modules/history/store/historyQuery';

import { card } from '@tests/security/historyOwnerSetup';

const ids = (cards: ReturnType<typeof card>[]) => cards.map(({ id }) => id);

test('a date range includes both of its ends', () => {
  const cards = [100, 200, 300].map((id) => card(id));
  assert.deepEqual(ids(filterHistory(cards, { dateFrom: 200 })), [300, 200]);
  assert.deepEqual(ids(filterHistory(cards, { dateTo: 200 })), [200, 100]);
  assert.deepEqual(
    ids(filterHistory(cards, { dateFrom: 200, dateTo: 200 })),
    [200]
  );
});

test('sorting by title puts untitled cards last and the newest first among equals', () => {
  const cards = [
    card(1),
    card(2, { title: 'beta' }),
    card(3, { title: 'Alpha' }),
    card(4, { title: 'alpha' }),
    card(5)
  ];
  assert.deepEqual(
    ids(filterHistory(cards, { sort: 'title' })),
    [4, 3, 2, 5, 1]
  );
  assert.deepEqual(
    ids(filterHistory([...cards].reverse(), { sort: 'title' })),
    [4, 3, 2, 5, 1]
  );
});

test('tags are listed by use, then by name, whatever their case', () => {
  const tagged = (...lists: string[][]) =>
    lists.map((tags, index) => card(index + 1, { tags }));
  assert.deepEqual(
    collectTags(
      tagged(['rare', 'Mate'], ['mate', 'study'], ['MATE', 'study'], ['alpha'])
    ),
    ['Mate', 'study', 'alpha', 'rare']
  );
});
