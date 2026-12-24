import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createWeightedCache } from '@/lib/utils/weightedCache';

function filled(maxEntries: number, maxWeight: number, texts: string[]) {
  const cache = createWeightedCache<string>(
    maxEntries,
    maxWeight,
    (text) => text.length
  );
  for (const text of texts) cache.set(text[0]!, text);
  return (keys: string) => [...keys].map((key) => cache.get(key) ?? null);
}

describe('cache limited by count and weight', () => {
  test('the oldest entries leave when there are too many', () => {
    const read = filled(2, 100, ['a', 'b', 'c']);
    assert.deepEqual(read('abc'), [null, 'b', 'c']);
  });

  test('as many old entries leave as the weight needs, and no more', () => {
    const read = filled(9, 6, ['aa', 'bb', 'cc', 'dddd']);
    assert.deepEqual(read('abcd'), [null, null, 'cc', 'dddd']);
  });

  test('an entry of exactly the limit fits, a heavier one is not kept', () => {
    assert.deepEqual(filled(9, 3, ['a', 'bbb'])('ab'), [null, 'bbb']);
    assert.deepEqual(filled(9, 3, ['a', 'bbbb'])('ab'), ['a', null]);
  });

  test('replacing an entry counts it once and makes it the newest', () => {
    const read = filled(2, 5, ['aa', 'b', 'aaa', 'c']);
    assert.deepEqual(read('abc'), ['aaa', null, 'c']);
  });

  test('a value that grew too heavy does not leave the old one behind', () => {
    assert.deepEqual(filled(2, 3, ['a', 'aaaa'])('a'), [null]);
  });
});
