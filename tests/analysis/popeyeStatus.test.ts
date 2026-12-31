import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { popeyeStatus } from '@/modules/analysis/session/engineStatus';

const status = (
  name: string,
  counts: { solutions?: number; tries?: number; setPlay?: number } = {},
  enabled = true
) =>
  popeyeStatus(
    { status: name, elapsedMs: 200 },
    { solutions: 0, tries: 0, setPlay: 0, ...counts },
    0,
    enabled
  );

describe('the status line of Popeye', () => {
  test('names a single solution, try and set play', () => {
    assert.equal(
      status('complete', { solutions: 1, tries: 1, setPlay: 1 }),
      '1 solution · 1 try · 1 set play · 0.2 s'
    );
  });

  test('an unfinished search tells what it found', () => {
    for (const name of ['timeout', 'stopped'])
      assert.equal(status(name, { solutions: 1 }), '1 solution · 0.2 s');
  });

  test('an unfinished search without a solution does not count to zero', () => {
    assert.equal(status('timeout'), 'Time limit reached');
    assert.equal(status('stopped'), 'Ready');
    assert.equal(status('stopped', {}, false), 'Paused');
  });
});
