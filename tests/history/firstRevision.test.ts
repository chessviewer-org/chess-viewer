import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextRevision } from '@/modules/history/sync/revisionVector';

test('the revisions of a new browser are counted from one', () => {
  const first = nextRevision(undefined, 'phone');
  assert.deepEqual(first, { c: 1, a: 'phone', v: { phone: 1 } });
  assert.deepEqual(nextRevision(first, 'phone'), {
    c: 2,
    a: 'phone',
    v: { phone: 2 }
  });
});
