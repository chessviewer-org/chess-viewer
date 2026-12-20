import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import { useDebouncedCommit } from '@/lib/hooks/useLocalStorage';
import {
  syncFromCloud,
  usePreferenceSetting
} from '@/modules/appearance/hooks/usePreferenceSetting';
import { hydrateFromSync } from '@/modules/auth/storage/syncHydration';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { actSync, renderHook } from '@tests/support/dom';
import {
  captureConsole,
  deferred,
  nextTask,
  stubProperty
} from '@tests/support/globals';
import { fakeWindow, storage } from '@tests/support/uiStateEnv';

import { advance, failingStorage, fakeTimers } from './uiSetup';

describe('useDebouncedCommit', () => {
  test('commits only the last request after the delay', (t) => {
    fakeTimers(t);
    const commits: string[] = [];
    const h = renderHook(() => useDebouncedCommit(200));
    actSync(() => h.current(() => commits.push('first')));
    advance(t, 150);
    actSync(() => h.current(() => commits.push('second')));
    advance(t, 199);
    assert.deepStrictEqual(commits, []);
    advance(t, 1);
    assert.deepStrictEqual(commits, ['second']);
  });

  test('commits the pending request on unmount and never again', (t) => {
    fakeTimers(t);
    const commits: string[] = [];
    const h = renderHook(() => useDebouncedCommit(200));
    actSync(() => h.current(() => commits.push('pending')));
    h.unmount();
    assert.deepStrictEqual(commits, ['pending']);
    advance(t, 1000);
    assert.deepStrictEqual(commits, ['pending']);
  });

  test('commits the pending request when the page is hidden', (t) => {
    fakeTimers(t);
    const commits: string[] = [];
    const h = renderHook(() => useDebouncedCommit(200));
    actSync(() => h.current(() => commits.push('pending')));
    dispatchEvent(new Event('pagehide'));
    assert.deepStrictEqual(commits, ['pending']);
    advance(t, 1000);
    assert.deepStrictEqual(commits, ['pending']);
  });
});

describe('usePreferenceSetting', () => {
  const KEY = 'pref';
  const EVENT = 'pref-change';
  const read = () => (storage.getItem(KEY) === '"b"' ? 'b' : 'a');

  test('selecting stores JSON, syncs to the cloud and notifies listeners', (t) => {
    const cloud = t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    const events: string[] = [];
    fakeWindow.addEventListener(EVENT, () => events.push(EVENT));
    const h = renderHook(() =>
      usePreferenceSetting<'a' | 'b'>(KEY, EVENT, read)
    );
    assert.equal(h.current[0], 'a');
    actSync(() => h.current[1]('b'));
    assert.equal(h.current[0], 'b');
    assert.equal(storage.getItem(KEY), '"b"');
    assert.deepStrictEqual(
      cloud.mock.calls.map((c) => c.arguments),
      [[KEY, '"b"']]
    );
    assert.deepStrictEqual(events, [EVENT]);
  });

  test('re-reads on the change event and on cross-tab storage events', () => {
    const h = renderHook(() =>
      usePreferenceSetting<'a' | 'b'>(KEY, EVENT, read)
    );
    storage.setItem(KEY, '"b"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('storage'));
    });
    assert.equal(h.current[0], 'b');
    storage.setItem(KEY, '"a"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event(EVENT));
    });
    assert.equal(h.current[0], 'a');
  });

  test('removes both listeners on unmount', () => {
    const h = renderHook(() =>
      usePreferenceSetting<'a' | 'b'>(KEY, EVENT, read)
    );
    assert.deepStrictEqual(fakeWindow.activeListeners(), [EVENT, 'storage']);
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });

  test('keeps the selection in memory and logs when storing fails', (t) => {
    const errors = captureConsole(t, 'error');
    const h = renderHook(() =>
      usePreferenceSetting<'a' | 'b'>(KEY, EVENT, read)
    );
    stubProperty(fakeWindow, 'localStorage', failingStorage(new Error('full')));
    actSync(() => h.current[1]('b'));
    assert.equal(h.current[0], 'b');
    assert.deepStrictEqual(errors(), ['pref save failed: Error: full']);
  });
});

describe('syncFromCloud', () => {
  const KEY = 'pref';
  const EVENT = 'pref-change';
  const isValid = (value: unknown) => value === 'x' || value === 'y';

  async function settle(t: TestContext) {
    t.mock.timers.tick(100);
    await nextTask();
  }

  test('stores a valid cloud value as JSON and announces it once', async (t) => {
    fakeTimers(t);
    t.mock.method(syncStorage, 'get', async () => ({ value: '"y"' }));
    const events: string[] = [];
    fakeWindow.addEventListener(EVENT, () => events.push(EVENT));
    syncFromCloud(KEY, EVENT, isValid);
    await settle(t);
    assert.equal(storage.getItem(KEY), '"y"');
    assert.deepStrictEqual(events, [EVENT]);
  });

  test('accepts a legacy unquoted cloud value', async (t) => {
    fakeTimers(t);
    t.mock.method(syncStorage, 'get', async () => ({ value: 'x' }));
    syncFromCloud(KEY, EVENT, isValid);
    await settle(t);
    assert.equal(storage.getItem(KEY), '"x"');
  });

  test('ignores invalid cloud values', async (t) => {
    fakeTimers(t);
    t.mock.method(syncStorage, 'get', async () => ({ value: '"evil"' }));
    const events: string[] = [];
    fakeWindow.addEventListener(EVENT, () => events.push(EVENT));
    syncFromCloud(KEY, EVENT, isValid);
    await settle(t);
    assert.equal(storage.getItem(KEY), null);
    assert.deepStrictEqual(events, []);
  });

  test('does not announce a value identical to the stored one', async (t) => {
    fakeTimers(t);
    storage.setItem(KEY, '"y"');
    t.mock.method(syncStorage, 'get', async () => ({ value: '"y"' }));
    const events: string[] = [];
    fakeWindow.addEventListener(EVENT, () => events.push(EVENT));
    syncFromCloud(KEY, EVENT, isValid);
    await settle(t);
    assert.deepStrictEqual(events, []);
  });

  test('cancelling before the timer fires never queries the cloud', async (t) => {
    fakeTimers(t);
    const get = t.mock.method(syncStorage, 'get', async () => ({
      value: '"y"'
    }));
    const cancel = syncFromCloud(KEY, EVENT, isValid);
    cancel();
    await settle(t);
    assert.equal(get.mock.callCount(), 0);
  });

  test('cancelling while the cloud responds discards the result', async (t) => {
    fakeTimers(t);
    const response = deferred<{ value: string }>();
    t.mock.method(syncStorage, 'get', () => response.promise);
    const cancel = syncFromCloud(KEY, EVENT, isValid);
    await settle(t);
    cancel();
    response.resolve({ value: '"y"' });
    await nextTask();
    assert.equal(storage.getItem(KEY), null);
  });
});

describe('hydrateFromSync', () => {
  test('applies the decoded JSON value', async (t) => {
    t.mock.method(syncStorage, 'get', async () => ({ value: '{"a":[1]}' }));
    const applied: unknown[] = [];
    await hydrateFromSync(
      'k',
      (value) => applied.push(value),
      () => false,
      'x'
    );
    assert.deepStrictEqual(applied, [{ a: [1] }]);
  });

  test('passes non-JSON text through as a string', async (t) => {
    t.mock.method(syncStorage, 'get', async () => ({ value: 'plain' }));
    const applied: unknown[] = [];
    await hydrateFromSync(
      'k',
      (value) => applied.push(value),
      () => false,
      'x'
    );
    assert.deepStrictEqual(applied, ['plain']);
  });

  test('applies nothing for a missing record, a non-string value or a cancelled request', async (t) => {
    const results = [null, { value: 5 }, { value: '"v"' }];
    let call = 0;
    t.mock.method(syncStorage, 'get', async () => results[call++]);
    const applied: unknown[] = [];
    const apply = (value: unknown) => applied.push(value);
    await hydrateFromSync('k', apply, () => false, 'x');
    await hydrateFromSync('k', apply, () => false, 'x');
    await hydrateFromSync('k', apply, () => true, 'x');
    assert.equal(call, 3);
    assert.deepStrictEqual(applied, []);
  });

  test('logs and resolves when the cloud read fails', async (t) => {
    const errors = captureConsole(t, 'error');
    t.mock.method(syncStorage, 'get', async () => {
      throw new Error('offline');
    });
    await hydrateFromSync(
      'k',
      () => {},
      () => false,
      'theme'
    );
    assert.deepStrictEqual(errors(), [
      'Failed to hydrate theme from sync: Error: offline'
    ]);
  });
});
