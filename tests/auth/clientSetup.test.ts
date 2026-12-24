import assert from 'node:assert/strict';
import { test } from 'node:test';

import { captureConsole, stubProperty } from '@tests/support/globals';

test('an address that is missing is reported and replaced', async (t) => {
  const warnings = captureConsole(t, 'warn');
  const env = Reflect.get(globalThis, '__VITE_TEST_ENV__') as object;
  stubProperty(env, 'VITE_SUPABASE_URL', 'example.test' as never);
  const requested: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string | URL | Request) => {
    requested.push(new URL(url instanceof Request ? url.url : url).origin);
    return new Response('[]');
  });
  const { supabase } = await import('@/modules/auth/core/Supabase');
  await supabase.rpc('probe');
  assert.deepEqual(requested, ['https://placeholder.supabase.co']);
  assert.equal(warnings().length, 1);
  assert.match(
    warnings()[0]!,
    /^VITE_SUPABASE_URL is missing or invalid\..*valid URL/
  );
});
