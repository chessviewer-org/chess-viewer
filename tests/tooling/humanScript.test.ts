import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { verifyHuman } from '@/lib/platform/humanVerification';

import { nextTask, restoreStubs, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

afterEach(restoreStubs);

test('a verification script that fails to load is loaded again next time', async () => {
  const scripts = () => [...document.head.querySelectorAll('script')];
  const failed = verifyHuman();
  await nextTask();
  assert.deepEqual(
    scripts().map(({ src, async }) => [src, async]),
    [
      [
        'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback&render=explicit',
        true
      ]
    ]
  );
  (scripts()[0]!.onerror as () => void)();
  assert.equal(await failed, false);
  assert.equal(scripts().length, 0);

  const again = verifyHuman();
  assert.equal(verifyHuman(), again);
  await nextTask();
  assert.equal(scripts().length, 1);
  let rendered = 0;
  stubProperty(window, 'turnstile', {
    render: (_: unknown, options: { 'error-callback': () => void }) => {
      rendered++;
      queueMicrotask(() => queueMicrotask(options['error-callback']));
      return 'widget';
    },
    reset: () => {},
    execute: () => {}
  });
  stubProperty(
    Reflect.get(globalThis, '__VITE_TEST_ENV__') as object,
    'VITE_TURNSTILE_SITE_KEY',
    'key'
  );
  window.onloadTurnstileCallback!();
  assert.equal(await again, false);
  assert.equal(rendered, 1);
});
