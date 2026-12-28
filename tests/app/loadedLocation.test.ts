import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle } from '@tests/support/appHarness';
import { actAsync, renderHook } from '@tests/support/dom';
import { visitPath } from '@tests/support/domEnvironment';

visitPath('/');
const { useLoadedPath } = await import('@/app/routes/loadedLocation');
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
    const first = renderHook(() => useLoadedPath());
    const second = renderHook(() => useLoadedPath());
    assert.equal(first.current, '/');
    await go('/auth/forgot-password');
    assert.deepEqual(
      [first.current, second.current],
      ['/auth/forgot-password', '/auth/forgot-password']
    );
    first.unmount();
    await go('/docs');
    assert.equal(second.current, '/docs');
    assert.equal(first.current, '/auth/forgot-password');
    second.unmount();
    await go('/auth/forgot-password');
    const third = renderHook(() => useLoadedPath());
    await actAsync(() => settle());
    assert.equal(third.current, '/auth/forgot-password');
    third.unmount();
  });

  test('listens to the address once and stops when nobody reads it', async (t) => {
    const added = t.mock.method(window, 'addEventListener');
    const removed = t.mock.method(window, 'removeEventListener');
    const count = (method: typeof added | typeof removed) =>
      method.mock.calls.filter(({ arguments: [type] }) => type === 'popstate')
        .length;
    const first = renderHook(() => useLoadedPath());
    const second = renderHook(() => useLoadedPath());
    assert.equal(count(added), 1);
    first.unmount();
    assert.equal(count(removed), 0);
    second.unmount();
    assert.equal(count(removed), 1);
  });
});
