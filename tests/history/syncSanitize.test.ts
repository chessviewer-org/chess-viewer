import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { sanitizeEntries } from '@/modules/history/store/historySanitize';

import { A, B, entry } from './historyFixtures';

const sync = (data: Record<string, unknown>) =>
  sanitizeEntries([{ ...entry(1, A), ...data }])[0];

describe('imported sync metadata', () => {
  test('revision vectors keep only bounded actors with positive counts', () => {
    const many = Object.fromEntries(
      Array.from({ length: 33 }, (_, i) => [`d${i}`, 1])
    );
    const card = sync({
      revs: {
        title: { c: 3, a: 'a', v: { a: 3, ['x'.repeat(65)]: 1, b: 0, c: 1.5 } },
        note: { c: 1, a: 'a', v: many },
        tags: { c: 1, a: 'a', v: 5 },
        composition: 'rev'
      }
    });
    assert.deepStrictEqual(card?.revs, {
      title: { c: 3, a: 'a', v: { a: 3 } }
    });
  });

  test('revision groups that are not an object are dropped', () => {
    assert.equal(sync({ revs: 'all' })?.revs, undefined);
    assert.deepStrictEqual(sync({ revs: {} })?.revs, {});
  });

  test('conflicts keep valid compositions and drop non-object items', () => {
    const rev = { c: 1, a: 'a', v: { a: 1 } };
    const card = sync({
      conflicts: [null, 'title', { field: 'composition', value: B, rev }]
    });
    assert.deepStrictEqual(card?.conflicts, [
      { field: 'composition', value: B, rev }
    ]);
    assert.equal(sync({ conflicts: [null] })?.conflicts, undefined);
  });
});
