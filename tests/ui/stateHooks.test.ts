import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement, hydrate } from 'preact';
import { useState } from 'react';

import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { useValueChange } from '@/lib/hooks/useValueChange';
import { useVisited } from '@/lib/hooks/useVisited';
import { duringHydration } from '@/lib/platform/hydration';
import { STORAGE_FULL_EVENT } from '@/lib/platform/storageHealth';
import { WORKSPACE_DATABASE } from '@/lib/platform/workspaceStore';
import { emailProblem } from '@/views/auth/utils/authUtils';

import { actAsync, actSync, hookRoot, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { captureConsole, nextTask, stubProperty } from '@tests/support/globals';
import { fakeWindow, storage } from '@tests/support/uiStateEnv';

import { advance, failingStorage, fakeTimers } from './uiSetup';

describe('useLatestRef', () => {
  test('holds the value of the latest committed render', () => {
    const h = renderHook((value: string) => useLatestRef(value), 'a' as string);
    const ref = h.current;
    assert.equal(ref.current, 'a');
    h.rerender('b');
    assert.equal(h.current, ref);
    assert.equal(ref.current, 'b');
  });
});

describe('useValueChange', () => {
  test('runs only when the value changes, not on mount or equal rerenders', () => {
    const calls: number[] = [];
    const h = renderHook(
      (value: number) => useValueChange(value, () => calls.push(value)),
      1 as number
    );
    assert.deepStrictEqual(calls, []);
    h.rerender(1);
    assert.deepStrictEqual(calls, []);
    h.rerender(2);
    assert.deepStrictEqual(calls, [2]);
    h.rerender(2);
    h.rerender(1);
    assert.deepStrictEqual(calls, [2, 1]);
  });

  test('state set from the callback is visible in the same commit', () => {
    const h = renderHook((value: number) => {
      const [resets, setResets] = useState(0);
      useValueChange(value, () => setResets((count) => count + 1));
      return resets;
    }, 1 as number);
    assert.equal(h.current, 0);
    h.rerender(2);
    assert.equal(h.current, 1);
  });

  test('NaN does not count as a change', () => {
    const calls: number[] = [];
    const h = renderHook(
      (value: number) => useValueChange(value, () => calls.push(value)),
      Number.NaN
    );
    h.rerender(Number.NaN);
    assert.deepStrictEqual(calls, []);
  });
});

describe('useVisited', () => {
  test('remembers every value it has been current for', () => {
    const h = renderHook(
      (current: string) => useVisited(current),
      'a' as string
    );
    assert.deepStrictEqual(
      [h.current('a'), h.current('b'), h.current('c')],
      [true, false, false]
    );
    h.rerender('b');
    h.rerender('a');
    assert.deepStrictEqual(
      [h.current('a'), h.current('b'), h.current('c')],
      [true, true, false]
    );
  });

  test('each hook instance keeps its own history', () => {
    const first = renderHook(
      (current: string) => useVisited(current),
      'a' as string
    );
    const second = renderHook(
      (current: string) => useVisited(current),
      'b' as string
    );
    assert.deepStrictEqual(
      [first.current('b'), second.current('a')],
      [false, false]
    );
  });
});

describe('emailProblem', () => {
  const cases: [string, string][] = [
    ['', 'Email is required.'],
    ['   ', 'Email is required.'],
    ['user', 'Please enter a valid email address.'],
    ['user@host', 'Please enter a valid email address.'],
    ['a b@host.az', 'Please enter a valid email address.'],
    ['a@@host.az', 'Please enter a valid email address.'],
    ['user@host.az', ''],
    ['  user@host.az  ', '']
  ];
  for (const [email, problem] of cases)
    test(`${JSON.stringify(email)} gives ${JSON.stringify(problem)}`, () => {
      assert.equal(emailProblem(email), problem);
    });
});

describe('useLocalStorage', () => {
  test('keeps a copy in IndexedDB and restores it when localStorage loses the key', async () => {
    const fake = installFakeIndexedDb();
    const first = renderHook(() => useLocalStorage('chess-fen', 'start'));
    actSync(() => first.current[1]('8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1'));
    first.unmount();
    for (let tick = 0; tick < 5; tick++) await nextTask();
    assert.deepEqual(fake.rows(WORKSPACE_DATABASE, 'values'), [
      { id: 'chess-fen', value: '"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"' }
    ]);
    storage.clear();
    const second = renderHook(() => useLocalStorage('chess-fen', 'start'));
    assert.equal(second.current[0], 'start');
    for (let tick = 0; tick < 5; tick++) await actAsync(nextTask);
    assert.equal(second.current[0], '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1');
    assert.equal(
      storage.getItem('chess-fen'),
      '"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"'
    );
    second.unmount();
  });

  test('does not overwrite a change the user made before the copy arrives', async () => {
    installFakeIndexedDb();
    const first = renderHook(() => useLocalStorage('chess-fen', 'start'));
    actSync(() => first.current[1]('saved'));
    first.unmount();
    for (let tick = 0; tick < 5; tick++) await nextTask();
    storage.clear();
    const second = renderHook(() => useLocalStorage('chess-fen', 'start'));
    actSync(() => second.current[1]('typed'));
    for (let tick = 0; tick < 5; tick++) await actAsync(nextTask);
    assert.equal(second.current[0], 'typed');
    second.unmount();
  });

  test('returns the initial value when the key is absent', () => {
    const h = renderHook(() => useLocalStorage('k', { n: 1 }));
    assert.deepStrictEqual(h.current[0], { n: 1 });
  });

  test('restores a stored structured value', () => {
    storage.setItem('k', JSON.stringify({ a: 1, b: [2, 3] }));
    const h = renderHook(() => useLocalStorage<object>('k', {}));
    assert.deepStrictEqual(h.current[0], { a: 1, b: [2, 3] });
  });

  for (const corrupt of ['{"a":', 'undefined', 'not json', '']) {
    test(`falls back to the initial value for corrupt data ${JSON.stringify(corrupt)}`, () => {
      storage.setItem('k', corrupt);
      const h = renderHook(() => useLocalStorage('k', 42));
      assert.equal(h.current[0], 42);
    });
  }

  test('does not read storage during hydration and loads it right after mounting', () => {
    storage.setItem('k', '7');
    const seen: number[] = [];
    function Probe() {
      const [value] = useLocalStorage('k', 0);
      seen.push(value);
      return null;
    }
    duringHydration(() => {
      actSync(() => hydrate(createElement(Probe, null), hookRoot()));
    });
    assert.equal(seen[0], 0);
    assert.deepStrictEqual([...new Set(seen.slice(1))], [7]);
  });

  test('loads the new key value when the key changes', () => {
    storage.setItem('a', '1');
    storage.setItem('b', '2');
    const h = renderHook(
      (key: string) => useLocalStorage(key, 0),
      'a' as string
    );
    assert.equal(h.current[0], 1);
    h.rerender('b');
    assert.equal(h.current[0], 2);
  });

  test('persists only the latest value, 300ms after the last change', (t) => {
    fakeTimers(t);
    const h = renderHook(() => useLocalStorage('k', 0));
    actSync(() => h.current[1](1));
    advance(t, 299);
    assert.equal(storage.getItem('k'), null);
    actSync(() => h.current[1](2));
    advance(t, 299);
    assert.equal(storage.getItem('k'), null);
    advance(t, 1);
    assert.equal(storage.getItem('k'), '2');
    assert.equal(h.current[0], 2);
  });

  test('applies functional updates to the previous value', (t) => {
    fakeTimers(t);
    const h = renderHook(() => useLocalStorage('k', 10));
    actSync(() => h.current[1]((previous) => previous + 5));
    assert.equal(h.current[0], 15);
    advance(t, 300);
    assert.equal(storage.getItem('k'), '15');
  });

  test('does not write when the value is unchanged', (t) => {
    fakeTimers(t);
    const h = renderHook(() => useLocalStorage('k', 3));
    actSync(() => h.current[1](3));
    advance(t, 1000);
    assert.equal(storage.getItem('k'), null);
  });

  test('flushes a pending write when unmounting', (t) => {
    fakeTimers(t);
    const h = renderHook(() => useLocalStorage('k', 0));
    actSync(() => h.current[1](5));
    assert.equal(storage.getItem('k'), null);
    h.unmount();
    assert.equal(storage.getItem('k'), '5');
  });

  test('flushes a pending write to the old key when the key changes', (t) => {
    fakeTimers(t);
    const h = renderHook(
      (key: string) => useLocalStorage(key, 0),
      'a' as string
    );
    actSync(() => h.current[1](7));
    h.rerender('b');
    assert.equal(storage.getItem('a'), '7');
    assert.equal(storage.getItem('b'), null);
  });

  test('flushes pending writes when the page is hidden', (t) => {
    fakeTimers(t);
    const h = renderHook(() => useLocalStorage('k', 0));
    actSync(() => h.current[1](9));
    dispatchEvent(new Event('pagehide'));
    assert.equal(storage.getItem('k'), '9');
  });

  test('keeps the in-memory value and warns the user when the quota is exceeded', (t) => {
    fakeTimers(t);
    let warnings = 0;
    const onFull = () => warnings++;
    fakeWindow.addEventListener(STORAGE_FULL_EVENT, onFull);
    t.after(() => fakeWindow.removeEventListener(STORAGE_FULL_EVENT, onFull));
    const h = renderHook(() => useLocalStorage('k', 0));
    const quota = new Error('full');
    quota.name = 'QuotaExceededError';
    stubProperty(fakeWindow, 'localStorage', failingStorage(quota));
    actSync(() => h.current[1](1));
    advance(t, 300);
    assert.equal(h.current[0], 1);
    assert.equal(warnings, 1);
  });

  test('logs other write failures as errors', (t) => {
    fakeTimers(t);
    const errors = captureConsole(t, 'error');
    const h = renderHook(() => useLocalStorage('k', 0));
    stubProperty(fakeWindow, 'localStorage', failingStorage(new Error('boom')));
    actSync(() => h.current[1](1));
    advance(t, 300);
    assert.deepStrictEqual(errors(), [
      'Error saving k to localStorage: Error: boom'
    ]);
  });

  test('falls back to the initial value and logs when reading throws', (t) => {
    const errors = captureConsole(t, 'error');
    stubProperty(fakeWindow, 'localStorage', {
      ...storage,
      getItem: () => {
        throw new Error('denied');
      }
    });
    const h = renderHook(() => useLocalStorage('k', 'init'));
    assert.equal(h.current[0], 'init');
    assert.deepStrictEqual(errors(), [
      'Error loading k from localStorage: Error: denied'
    ]);
  });
});
