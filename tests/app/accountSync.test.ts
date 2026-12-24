import assert from 'node:assert/strict';
import { test } from 'node:test';

import { syncAccountHistory } from '@/app/accountSync';

import { settle } from '@tests/support/appHarness';

test('the history of a new account is synced at once', async (t) => {
  await import('@/modules/history/sync/cloudSync');
  const delays: unknown[] = [];
  const real = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (run: () => void, ms?: number) => {
    delays.push([/runCloudSync/.test(String(run)), ms]);
    return real(run, ms);
  });
  syncAccountHistory();
  await settle();
  assert.deepEqual(
    delays.filter((entry) => (entry as unknown[])[0]),
    [[true, 0]]
  );
});
