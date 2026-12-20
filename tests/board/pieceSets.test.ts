import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { AVAILABLE_PIECE_SETS, sortPieceSets } from '@/lib/pieces/pieceSets';

const POPULAR = [
  'cburnett',
  'merida',
  'staunty',
  'maestro',
  'horsey',
  'fantasy',
  'leipzig',
  'pixel',
  'gioco',
  'governor',
  'tatiana',
  'dubrovny',
  'fresca',
  'cardinal',
  'icpieces',
  'companion',
  'california',
  'pirouetti',
  'kosal',
  'spatial'
];

describe('piece sets', () => {
  test('popular order lists every available set once, most used first', () => {
    assert.deepEqual(
      sortPieceSets('popular').map((set) => set.id),
      POPULAR
    );
  });

  test('name order sorts by display name and leaves the catalogue untouched', () => {
    const byName = sortPieceSets('name').map((set) => set.name);
    assert.deepEqual(byName.slice(0, 4), [
      'California',
      'Cardinal',
      'Classic (CBurnett)',
      'Companion'
    ]);
    assert.equal(byName.at(-1), 'Tatiana');
    assert.deepEqual(
      [...byName].sort((a, b) => a.localeCompare(b)),
      byName
    );
    assert.deepEqual(
      AVAILABLE_PIECE_SETS.map((set) => set.id),
      POPULAR
    );
  });
});
