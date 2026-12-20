import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { sanitizeFileName } from '@/lib/utils/safeFileName';

describe('sanitizeFileName', () => {
  test('replaces unsafe characters and whitespace', () => {
    assert.equal(
      sanitizeFileName('a/b\\\\c:d*e?f"g<h>i|j&k'),
      'a-b--c-d-e-f-g-h-i-j-k'
    );
    assert.equal(sanitizeFileName('Mate in  two'), 'Mate_in_two');
  });

  test('trims leading and trailing dots and caps the length at 100', () => {
    assert.equal(sanitizeFileName('..hidden..'), 'hidden');
    assert.equal(sanitizeFileName('x'.repeat(120)), 'x'.repeat(100));
  });

  test('falls back when nothing usable is given or left', () => {
    for (const value of [undefined, null, '', '...'])
      assert.equal(sanitizeFileName(value), 'chess-position');
  });
});
