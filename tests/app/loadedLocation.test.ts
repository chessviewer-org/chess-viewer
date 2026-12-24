import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle } from '@tests/support/appHarness';
import { actAsync, renderHook } from '@tests/support/dom';
import { visitPath } from '@tests/support/domEnvironment';

visitPath('/');
const { useLoadedLocation } = await import('@/app/routes/loadedLocation');
const { preloadPage } = await import('@/app/routes/pages');

const go = (path: string) =>
  actAsync(async () => {
    visitPath(path);
    window.dispatchEvent(new Event('popstate'));
    await settle();
  });

describe('the page that is shown', () => {
  test('follows the address for every reader until the last one leaves', async () => {
    await preloadPage('/auth/forgot-password');
    await preloadPage('/docs');
    const first = renderHook(() => useLoadedLocation());
    const second = renderHook(() => useLoadedLocation());
    assert.equal(first.current[0], '/');
    await go('/auth/forgot-password');
    assert.deepEqual(
      [first.current[0], second.current[0]],
      ['/auth/forgot-password', '/auth/forgot-password']
    );
    first.unmount();
    await go('/docs');
    assert.equal(second.current[0], '/docs');
    assert.equal(first.current[0], '/auth/forgot-password');
    second.unmount();
    await go('/auth/forgot-password');
    const third = renderHook(() => useLoadedLocation());
    await actAsync(() => settle());
    assert.equal(third.current[0], '/auth/forgot-password');
    third.unmount();
  });

  test('listens to the address once and stops when nobody reads it', async (t) => {
    const added = t.mock.method(globalThis, 'addEventListener');
    const removed = t.mock.method(globalThis, 'removeEventListener');
    const count = (method: typeof added | typeof removed) =>
      method.mock.calls.filter(({ arguments: [type] }) => type === 'popstate')
        .length;
    const first = renderHook(() => useLoadedLocation());
    const second = renderHook(() => useLoadedLocation());
    assert.equal(count(added), 1);
    first.unmount();
    assert.equal(count(removed), 0);
    second.unmount();
    assert.equal(count(removed), 1);
  });
});
