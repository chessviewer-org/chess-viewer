import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { memoizeString } from '@/lib/utils/memoize';

function counted(options?: { limit?: number; maxKeyLength?: number }) {
  const computed: string[] = [];
  const read = memoizeString((key) => {
    computed.push(key);
    return key.length === 0 ? undefined : key.toUpperCase();
  }, options);
  return { computed, read };
}

describe('memoized text function', () => {
  test('computes each key once, also when the result is undefined', () => {
    const { computed, read } = counted();
    assert.deepEqual(
      [read('a'), read('a'), read(''), read('')],
      ['A', 'A', undefined, undefined]
    );
    assert.deepEqual(computed, ['a', '']);
  });

  test('forgets the least recently used key above the limit', () => {
    const { computed, read } = counted({ limit: 2 });
    for (const key of ['a', 'b', 'a', 'c', 'a', 'b']) read(key);
    assert.deepEqual(computed, ['a', 'b', 'c', 'b']);
  });

  test('a key above the length limit is never kept', () => {
    const { computed, read } = counted({ maxKeyLength: 2 });
    for (const key of ['ab', 'ab', 'abc', 'abc']) read(key);
    assert.deepEqual(computed, ['ab', 'abc', 'abc']);
  });

  test('keeps 256 keys of up to 4096 characters by default', () => {
    const { computed, read } = counted();
    for (let key = 0; key < 256; key++) read(String(key));
    read('0');
    assert.equal(computed.length, 256);
    read('new');
    read('1');
    assert.deepEqual(computed.slice(256), ['new', '1']);
    const longest = 'x'.repeat(4096);
    read(longest);
    read(longest);
    read(`${longest}x`);
    read(`${longest}x`);
    assert.equal(computed.length, 261);
  });
});
