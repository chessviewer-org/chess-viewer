import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  needsParameters,
  rankKeywords,
  uniqueKeys
} from '@/modules/fairy/keywordSearch';

import { KEYWORDS } from '@tests/support/appDataFixtures';

describe('keyword search', () => {
  test('keywords need parameters only when a non-optional syntax is declared', () => {
    assert.equal(needsParameters(undefined), false);
    assert.equal(needsParameters({ name: 'Circe' }), false);
    assert.equal(needsParameters({ name: 'Circe', syntax: '' }), false);
    assert.equal(
      needsParameters({ name: 'Circe', syntax: 'Optional: variant' }),
      false
    );
    assert.equal(
      needsParameters({ name: 'Defence', syntax: 'Defence <n>' }),
      true
    );
    assert.equal(
      needsParameters({ name: 'X', syntax: 'optional lowercase' }),
      true
    );
  });

  test('an empty term returns a copy of the sorted list', () => {
    const sorted = [...KEYWORDS];
    const ranked = rankKeywords(sorted, '');
    assert.deepEqual(ranked, sorted);
    assert.notEqual(ranked, sorted);
  });

  test('prefix matches come first, then name-or-syntax matches, each in the given order', () => {
    const sorted = [...KEYWORDS].sort((a, b) => a.name.localeCompare(b.name));
    assert.deepEqual(
      rankKeywords(sorted, 'circe').map(({ name }) => name),
      ['Circe', 'Anticirce']
    );
    assert.deepEqual(
      rankKeywords(sorted, 'ma').map(({ name }) => name),
      ['Madrasi', 'MaxSolutions']
    );
    assert.deepEqual(
      rankKeywords(sorted, 'family').map(({ name }) => name),
      ['Anticirce']
    );
    assert.deepEqual(
      rankKeywords(sorted, 'moves').map(({ name }) => name),
      ['Defence']
    );
    assert.deepEqual(rankKeywords(sorted, 'zzz'), []);
  });

  test('duplicate texts get numbered keys in order', () => {
    assert.deepEqual(
      uniqueKeys([
        { text: 'Circe' },
        { text: 'Madrasi' },
        { text: 'Circe' },
        { text: 'Circe' }
      ]),
      ['Circe#1', 'Madrasi#1', 'Circe#2', 'Circe#3']
    );
    assert.deepEqual(uniqueKeys([]), []);
  });
});
