import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';
import type { TouchEvent as ReactTouchEvent } from 'react';
import { useState } from 'react';

import { useAppTheme } from '@/app/theme/hooks/useAppTheme';
import { syncStorage } from '@/auth/storage/syncStorage';
import { useTabKeyboard } from '@/components/layout/Sidebar/hooks/useTabKeyboard';
import { emailProblem } from '@/pages/AuthPages/utils/authUtils';
import {
  useCopyToClipboard,
  useOutsideClick,
  useScrollLock
} from '@/shared/hooks/useDOM';
import {
  type EditorKeyboardActions,
  useEditorKeyboard,
  useEscapeKey
} from '@/shared/hooks/useKeyboard';
import { useLatestRef } from '@/shared/hooks/useLatestRef';
import {
  useListboxKeyboard,
  type UseListboxKeyboardParams
} from '@/shared/hooks/useListboxKeyboard';
import {
  useDebouncedCommit,
  useLocalStorage
} from '@/shared/hooks/useLocalStorage';
import {
  useReducedMotionPreference,
  useReducedMotionSetting
} from '@/shared/hooks/useMotionPreferences';
import { useNotifications } from '@/shared/hooks/useNotifications';
import {
  type PaginationState,
  usePagination
} from '@/shared/hooks/usePagination';
import {
  syncFromCloud,
  usePreferenceSetting
} from '@/shared/hooks/usePreferenceSetting';
import { useThemeMode, useThemeModeSync } from '@/shared/hooks/useThemeMode';
import { useValueChange } from '@/shared/hooks/useValueChange';
import { useVisited } from '@/shared/hooks/useVisited';
import {
  formatDate,
  getDaysInMonth,
  getFirstDayOfMonth,
  MONTH_NAMES,
  WEEK_DAYS
} from '@/shared/ui/DatePicker/calendar';
import { useCalendarState } from '@/shared/ui/DatePicker/hooks/useCalendarState';
import { usePopoverCoords } from '@/shared/ui/DatePicker/hooks/usePopoverCoords';
import {
  REDUCED_MOTION_CHANGE_EVENT,
  REDUCED_MOTION_STORAGE_KEY
} from '@/shared/utils/a11yUtils';
import { duringHydration } from '@/shared/utils/hydration';
import {
  SNAPSHOT_KEY,
  stateFingerprint
} from '@/shared/utils/stateFingerprint';
import { STORAGE_FULL_EVENT } from '@/shared/utils/storageHealth';
import { hydrateFromSync } from '@/shared/utils/syncHydration';
import {
  isFollowingSystem,
  readThemeModePreference,
  resolveThemeMode,
  systemThemeMode,
  THEME_MODE_CHANGE_EVENT,
  THEME_MODE_STORAGE_KEY
} from '@/shared/utils/themeMode';
import { WORKSPACE_DATABASE } from '@/shared/utils/workspaceStore';

import { actAsync, actSync, renderHook } from './support/dom';
import { installFakeIndexedDb } from './support/fakeIndexedDb';
import {
  captureConsole,
  deferred,
  memoryStorage,
  nextTask,
  restoreStubs,
  stubGlobal,
  stubProperty
} from './support/globals';
import {
  asElement,
  fakeDocument,
  FakeElement,
  fakeWindow,
  keyEvent,
  media,
  reactKeyEvent,
  refTo,
  resetEnv,
  storage
} from './support/uiStateEnv';

afterEach(() => {
  restoreStubs();
  resetEnv();
});

function fakeTimers(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 });
  return t.mock.timers;
}

function advance(t: TestContext, ms: number) {
  actSync(() => t.mock.timers.tick(ms));
}

function failingStorage(error: Error): Storage {
  return {
    ...storage,
    getItem: storage.getItem,
    setItem: () => {
      throw error;
    }
  };
}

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
    duringHydration(() => {
      renderHook(() => {
        const [value] = useLocalStorage('k', 0);
        seen.push(value);
        return value;
      });
    });
    assert.deepStrictEqual(seen, [0, 7]);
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

describe('theme mode storage', () => {
  test('defaults to dark when nothing is stored', () => {
    assert.equal(readThemeModePreference(), 'dark');
    assert.equal(isFollowingSystem(), false);
  });

  test('reads JSON and legacy unquoted values', () => {
    storage.setItem(THEME_MODE_STORAGE_KEY, '"light"');
    assert.equal(readThemeModePreference(), 'light');
    storage.setItem(THEME_MODE_STORAGE_KEY, 'system');
    assert.equal(readThemeModePreference(), 'system');
    assert.equal(isFollowingSystem(), true);
  });

  test('ignores unknown stored values and falls back to the default', () => {
    for (const foreign of ['"purple"', '{"mode":"light"}', '42', '{broken']) {
      storage.setItem(THEME_MODE_STORAGE_KEY, foreign);
      assert.equal(readThemeModePreference(), 'dark', foreign);
      assert.equal(isFollowingSystem(), false, foreign);
    }
  });

  test('uses the legacy key only for plain light or dark', () => {
    storage.setItem('chess-theme', 'light');
    assert.equal(readThemeModePreference(), 'light');
    storage.setItem('chess-theme', 'system');
    assert.equal(readThemeModePreference(), 'dark');
    storage.setItem('chess-theme', '{"light":"#fff","dark":"#000"}');
    assert.equal(readThemeModePreference(), 'dark');
  });

  test('the current key wins over the legacy key', () => {
    storage.setItem('chess-theme', 'light');
    storage.setItem(THEME_MODE_STORAGE_KEY, '"dark"');
    assert.equal(readThemeModePreference(), 'dark');
  });

  test('treats unreadable storage as the default', () => {
    stubProperty(fakeWindow, 'localStorage', {
      ...storage,
      getItem: () => {
        throw new Error('denied');
      }
    });
    assert.equal(readThemeModePreference(), 'dark');
    assert.equal(isFollowingSystem(), false);
  });

  test('resolves system through the prefers-color-scheme query', () => {
    assert.equal(systemThemeMode(), 'light');
    media.set('(prefers-color-scheme: dark)', true);
    assert.equal(systemThemeMode(), 'dark');
    assert.equal(resolveThemeMode('system'), 'dark');
    assert.equal(resolveThemeMode('light'), 'light');
    media.set('(prefers-color-scheme: dark)', false);
    assert.equal(resolveThemeMode('system'), 'light');
    assert.equal(resolveThemeMode('dark'), 'dark');
  });
});

describe('useThemeMode', () => {
  test('selecting persists JSON, syncs and notifies', (t) => {
    const cloud = t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    const events: string[] = [];
    fakeWindow.addEventListener(THEME_MODE_CHANGE_EVENT, () =>
      events.push('changed')
    );
    const h = renderHook(() => useThemeMode());
    assert.equal(h.current[0], 'dark');
    actSync(() => h.current[1]('light'));
    assert.equal(h.current[0], 'light');
    assert.equal(storage.getItem(THEME_MODE_STORAGE_KEY), '"light"');
    assert.deepStrictEqual(
      cloud.mock.calls.map((c) => c.arguments),
      [[THEME_MODE_STORAGE_KEY, '"light"']]
    );
    assert.deepStrictEqual(events, ['changed']);
  });

  test('follows another tab through storage events', () => {
    const h = renderHook(() => useThemeMode());
    storage.setItem(THEME_MODE_STORAGE_KEY, '"system"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('storage'));
    });
    assert.equal(h.current[0], 'system');
  });

  test('stops listening after unmount', () => {
    const h = renderHook(() => useThemeMode());
    assert.deepStrictEqual(fakeWindow.activeListeners(), [
      THEME_MODE_CHANGE_EVENT,
      'storage'
    ]);
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});

describe('useThemeModeSync', () => {
  test('adopts a valid cloud preference and announces it', async (t) => {
    t.mock.method(syncStorage, 'get', async () => ({ value: '"light"' }));
    const events: string[] = [];
    fakeWindow.addEventListener(THEME_MODE_CHANGE_EVENT, () =>
      events.push('changed')
    );
    renderHook(() => useThemeModeSync());
    await actAsync(nextTask);
    assert.equal(storage.getItem(THEME_MODE_STORAGE_KEY), '"light"');
    assert.deepStrictEqual(events, ['changed']);
  });

  test('rejects an unknown cloud preference', async (t) => {
    t.mock.method(syncStorage, 'get', async () => ({ value: '"neon"' }));
    renderHook(() => useThemeModeSync());
    await actAsync(nextTask);
    assert.equal(storage.getItem(THEME_MODE_STORAGE_KEY), null);
  });

  test('discards a cloud response that arrives after unmount', async (t) => {
    const response = deferred<{ value: string }>();
    t.mock.method(syncStorage, 'get', () => response.promise);
    const h = renderHook(() => useThemeModeSync());
    h.unmount();
    response.resolve({ value: '"light"' });
    await nextTask();
    assert.equal(storage.getItem(THEME_MODE_STORAGE_KEY), null);
  });
});

describe('useReducedMotionPreference', () => {
  const OS_QUERY = '(prefers-reduced-motion: reduce)';
  const attribute = () =>
    fakeDocument.documentElement.getAttribute('data-reduced-motion');

  function mount(t: TestContext) {
    fakeTimers(t);
    const get = t.mock.method(syncStorage, 'get', async () => null);
    return { h: renderHook(() => useReducedMotionPreference()), get };
  }

  for (const [stored, expected] of [
    ['"reduce"', 'reduce'],
    ['"full"', 'full'],
    ['"system"', null],
    ['"bogus"', null],
    [null, null]
  ] as const) {
    test(`applies ${expected} for stored ${stored}`, (t) => {
      if (stored !== null) storage.setItem(REDUCED_MOTION_STORAGE_KEY, stored);
      mount(t);
      assert.equal(attribute(), expected);
    });
  }

  test('re-applies on the change event', (t) => {
    mount(t);
    storage.setItem(REDUCED_MOTION_STORAGE_KEY, '"reduce"');
    fakeWindow.dispatchEvent(new Event(REDUCED_MOTION_CHANGE_EVENT));
    assert.equal(attribute(), 'reduce');
  });

  test('re-applies on cross-tab storage events for its own key only', (t) => {
    mount(t);
    storage.setItem(REDUCED_MOTION_STORAGE_KEY, '"full"');
    fakeWindow.dispatchEvent(
      Object.assign(new Event('storage'), { key: 'unrelated' })
    );
    assert.equal(attribute(), null);
    fakeWindow.dispatchEvent(
      Object.assign(new Event('storage'), { key: REDUCED_MOTION_STORAGE_KEY })
    );
    assert.equal(attribute(), 'full');
  });

  test('re-applies when the OS motion preference changes and detaches on unmount', (t) => {
    const { h } = mount(t);
    assert.equal(media.listenerCount(OS_QUERY), 1);
    storage.setItem(REDUCED_MOTION_STORAGE_KEY, '"reduce"');
    media.set(OS_QUERY, true);
    assert.equal(attribute(), 'reduce');
    h.unmount();
    assert.equal(media.listenerCount(OS_QUERY), 0);
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });

  test('adopts a valid cloud preference after the idle delay', async (t) => {
    const { h } = mount(t);
    t.mock.method(syncStorage, 'get', async () => ({ value: '"reduce"' }));
    actSync(() => t.mock.timers.tick(100));
    await actAsync(nextTask);
    assert.equal(storage.getItem(REDUCED_MOTION_STORAGE_KEY), '"reduce"');
    assert.equal(attribute(), 'reduce');
    h.unmount();
  });

  test('unmounting before the idle delay cancels the cloud lookup', (t) => {
    const { h, get } = mount(t);
    h.unmount();
    t.mock.timers.tick(1000);
    assert.equal(get.mock.callCount(), 0);
  });
});

describe('useReducedMotionSetting', () => {
  test('reads, writes and cross-tab syncs the preference', (t) => {
    t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    const h = renderHook(() => useReducedMotionSetting());
    assert.equal(h.current[0], 'system');
    actSync(() => h.current[1]('reduce'));
    assert.equal(h.current[0], 'reduce');
    assert.equal(storage.getItem(REDUCED_MOTION_STORAGE_KEY), '"reduce"');
    storage.setItem(REDUCED_MOTION_STORAGE_KEY, '"full"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('storage'));
    });
    assert.equal(h.current[0], 'full');
  });
});

describe('useAppTheme', () => {
  const themeAttribute = () =>
    fakeDocument.documentElement.getAttribute('data-theme');
  const DARK_QUERY = '(prefers-color-scheme: dark)';

  function mount(t: TestContext) {
    t.mock.method(syncStorage, 'get', async () => null);
    return renderHook(() => useAppTheme());
  }

  test('starts from the injected initial theme', (t) => {
    stubProperty(fakeWindow, '__INITIAL_THEME__', 'light');
    storage.setItem(THEME_MODE_STORAGE_KEY, '"dark"');
    mount(t);
    assert.equal(themeAttribute(), 'light');
  });

  test('ignores an invalid injected theme and uses the stored preference', (t) => {
    stubProperty(fakeWindow, '__INITIAL_THEME__', 'blue');
    storage.setItem(THEME_MODE_STORAGE_KEY, '"light"');
    mount(t);
    assert.equal(themeAttribute(), 'light');
  });

  test('resolves a system preference from the color scheme query', (t) => {
    storage.setItem(THEME_MODE_STORAGE_KEY, '"system"');
    media.set(DARK_QUERY, true);
    mount(t);
    assert.equal(themeAttribute(), 'dark');
  });

  test('applies preference changes from the change event and other tabs', (t) => {
    mount(t);
    assert.equal(themeAttribute(), 'dark');
    storage.setItem(THEME_MODE_STORAGE_KEY, '"light"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event(THEME_MODE_CHANGE_EVENT));
    });
    assert.equal(themeAttribute(), 'light');
    storage.setItem(THEME_MODE_STORAGE_KEY, '"dark"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('storage'));
    });
    assert.equal(themeAttribute(), 'dark');
  });

  test('follows the OS color scheme only while the preference is system', (t) => {
    storage.setItem(THEME_MODE_STORAGE_KEY, '"system"');
    mount(t);
    assert.equal(themeAttribute(), 'light');
    actSync(() => media.set(DARK_QUERY, true));
    assert.equal(themeAttribute(), 'dark');
    actSync(() => media.set(DARK_QUERY, false));
    assert.equal(themeAttribute(), 'light');
    storage.setItem(THEME_MODE_STORAGE_KEY, '"dark"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event(THEME_MODE_CHANGE_EVENT));
    });
    actSync(() => media.set(DARK_QUERY, false));
    assert.equal(themeAttribute(), 'dark');
  });

  test('detaches every listener on unmount', (t) => {
    const h = mount(t);
    assert.equal(media.listenerCount(DARK_QUERY), 1);
    h.unmount();
    assert.equal(media.listenerCount(DARK_QUERY), 0);
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });

  test('animates a theme switch with a view transition and cleans up', async (t) => {
    const seen: Record<string, string | null> = {};
    const finished = deferred<void>();
    stubProperty(fakeDocument, 'startViewTransition', (update: () => void) => {
      const root = fakeDocument.documentElement;
      seen['transition'] = root.getAttribute('data-theme-transition');
      seen['x'] = root.style.getPropertyValue('--theme-reveal-x');
      seen['y'] = root.style.getPropertyValue('--theme-reveal-y');
      seen['radius'] = root.style.getPropertyValue('--theme-reveal-radius');
      update();
      return { finished: finished.promise };
    });
    mount(t);
    storage.setItem(THEME_MODE_STORAGE_KEY, '"light"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event(THEME_MODE_CHANGE_EVENT));
    });
    assert.deepStrictEqual(seen, {
      transition: 'to-light',
      x: '1024px',
      y: '0px',
      radius: `${Math.hypot(1024, 768)}px`
    });
    assert.equal(themeAttribute(), 'light');
    assert.equal(
      fakeDocument.documentElement.getAttribute('data-theme-transition'),
      'to-light'
    );
    finished.resolve();
    await nextTask();
    assert.equal(
      fakeDocument.documentElement.getAttribute('data-theme-transition'),
      null
    );
  });

  test('skips the view transition when reduced motion is requested', (t) => {
    let started = 0;
    stubProperty(fakeDocument, 'startViewTransition', () => {
      started++;
      return { finished: Promise.resolve() };
    });
    storage.setItem(REDUCED_MOTION_STORAGE_KEY, '"reduce"');
    mount(t);
    storage.setItem(THEME_MODE_STORAGE_KEY, '"light"');
    actSync(() => {
      fakeWindow.dispatchEvent(new Event(THEME_MODE_CHANGE_EVENT));
    });
    assert.equal(started, 0);
    assert.equal(themeAttribute(), 'light');
  });
});

describe('useNotifications', () => {
  function mount(t: TestContext) {
    fakeTimers(t);
    t.mock.method(Math, 'random', () => 0.5);
    return renderHook(() => useNotifications());
  }

  test('unmounting clears the pending dismissal timer', (t) => {
    const h = mount(t);
    actSync(() => h.current.info('x'));
    const clear = t.mock.method(globalThis, 'clearTimeout');
    h.unmount();
    assert.equal(clear.mock.callCount(), 1);
  });

  test('a new notification clears the previous timer before unmount cleanup', (t) => {
    const h = mount(t);
    actSync(() => h.current.info('first'));
    advance(t, 1);
    actSync(() => h.current.warning('second'));
    assert.deepStrictEqual(h.current.notifications, [
      { id: 1.5, message: 'second', type: 'warning', duration: 4000 }
    ]);
    const clear = t.mock.method(globalThis, 'clearTimeout');
    h.unmount();
    assert.equal(clear.mock.callCount(), 1);
  });

  for (const [kind, duration] of [
    ['info', 2500],
    ['warning', 4000],
    ['error', 4500]
  ] as const) {
    test(`${kind} shows one notification and dismisses it after ${duration}ms`, (t) => {
      const h = mount(t);
      actSync(() => h.current[kind]('hello'));
      assert.deepStrictEqual(h.current.notifications, [
        { id: 0.5, message: 'hello', type: kind, duration }
      ]);
      advance(t, duration - 1);
      assert.equal(h.current.notifications.length, 1);
      advance(t, 1);
      assert.deepStrictEqual(h.current.notifications, []);
    });
  }

  test('a new notification replaces the old one and cancels its timer', (t) => {
    const h = mount(t);
    actSync(() => h.current.error('first'));
    advance(t, 2000);
    actSync(() => h.current.info('second'));
    assert.deepStrictEqual(
      h.current.notifications.map((n) => n.message),
      ['second']
    );
    advance(t, 2499);
    assert.deepStrictEqual(
      h.current.notifications.map((n) => n.message),
      ['second']
    );
    advance(t, 1);
    assert.deepStrictEqual(h.current.notifications, []);
  });

  test('removing a notification clears its timer', (t) => {
    const h = mount(t);
    actSync(() => h.current.info('x'));
    const id = h.current.notifications[0]?.id ?? -1;
    actSync(() => h.current.removeNotification(id));
    assert.deepStrictEqual(h.current.notifications, []);
    const renders = h.renders;
    advance(t, 10000);
    assert.equal(h.renders, renders);
  });

  test('removing an unknown id keeps the current notification', (t) => {
    const h = mount(t);
    actSync(() => h.current.info('x'));
    actSync(() => h.current.removeNotification(999));
    assert.equal(h.current.notifications.length, 1);
  });
});

describe('useListboxKeyboard', () => {
  const LABELS = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'Date'];

  function mount(overrides: Partial<UseListboxKeyboardParams> = {}) {
    const calls = { open: 0, close: 0, select: [] as number[] };
    const props: UseListboxKeyboardParams = {
      isOpen: true,
      optionCount: LABELS.length,
      selectedIndex: 2,
      onOpen: () => calls.open++,
      onClose: () => calls.close++,
      onSelect: (index) => calls.select.push(index),
      ...overrides
    };
    const h = renderHook(
      (p: UseListboxKeyboardParams) => useListboxKeyboard(p),
      props
    );
    const press = (key: string, init?: Parameters<typeof reactKeyEvent>[1]) => {
      const event = reactKeyEvent(key, init);
      actSync(() => h.current.onKeyDown(event));
      return event;
    };
    return { h, calls, props, press };
  }

  const typeahead = { getOptionLabel: (index: number) => LABELS[index] ?? '' };

  test('starts on the selected option when opened and resets when closed', () => {
    const { h, props } = mount();
    assert.equal(h.current.activeIndex, 2);
    h.rerender({ ...props, isOpen: false });
    assert.equal(h.current.activeIndex, -1);
    h.rerender({ ...props, isOpen: true, selectedIndex: -1 });
    assert.equal(h.current.activeIndex, 0);
  });

  test('does not follow selection changes while open', () => {
    const { h, props } = mount();
    h.rerender({ ...props, selectedIndex: 4 });
    assert.equal(h.current.activeIndex, 2);
  });

  test('arrow keys move one option and clamp at both ends', () => {
    const { h, press } = mount({ selectedIndex: 3 });
    assert.equal(press('ArrowDown').defaultPrevented, true);
    assert.equal(h.current.activeIndex, 4);
    press('ArrowDown');
    assert.equal(h.current.activeIndex, 4);
    press('ArrowUp');
    assert.equal(h.current.activeIndex, 3);
    press('Home');
    assert.equal(h.current.activeIndex, 0);
    press('ArrowUp');
    assert.equal(h.current.activeIndex, 0);
    press('End');
    assert.equal(h.current.activeIndex, 4);
  });

  test('Home and End prevent default and jump to the first and last option', () => {
    const { h, press } = mount();
    assert.equal(press('End').defaultPrevented, true);
    assert.equal(h.current.activeIndex, 4);
    assert.equal(press('Home').defaultPrevented, true);
    assert.equal(h.current.activeIndex, 0);
  });

  test('arrows from no active option enter at the first or last option', () => {
    const { h, press } = mount();
    actSync(() => h.current.setActiveIndex(-1));
    press('ArrowDown');
    assert.equal(h.current.activeIndex, 0);
    actSync(() => h.current.setActiveIndex(-1));
    press('ArrowUp');
    assert.equal(h.current.activeIndex, 4);
  });

  test('an empty list keeps nothing active', () => {
    const { h, press } = mount({ optionCount: 0, selectedIndex: -1 });
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) press(key);
    assert.equal(h.current.activeIndex, -1);
  });

  test('shrinking the list clamps the active option', () => {
    const { h, props } = mount({ selectedIndex: 4 });
    h.rerender({ ...props, optionCount: 3 });
    assert.equal(h.current.activeIndex, 2);
    h.rerender({ ...props, optionCount: 0 });
    assert.equal(h.current.activeIndex, -1);
  });

  test('Enter selects the active option and is prevented', () => {
    const { calls, press } = mount();
    const event = press('Enter');
    assert.equal(event.defaultPrevented, true);
    assert.deepStrictEqual(calls.select, [2]);
  });

  test('Enter without an active option selects nothing', () => {
    const { h, calls, press } = mount();
    actSync(() => h.current.setActiveIndex(-1));
    const event = press('Enter');
    assert.equal(event.defaultPrevented, true);
    assert.deepStrictEqual(calls.select, []);
  });

  test('Space selects only when typeahead labels are provided', () => {
    const plain = mount();
    const plainEvent = plain.press(' ');
    assert.equal(plainEvent.defaultPrevented, false);
    assert.deepStrictEqual(plain.calls.select, []);
    const labelled = mount(typeahead);
    labelled.press(' ');
    labelled.press('Spacebar');
    assert.deepStrictEqual(labelled.calls.select, [2, 2]);
  });

  test('Escape closes and is prevented, Tab closes without preventing', () => {
    const { calls, press } = mount();
    assert.equal(press('Escape').defaultPrevented, true);
    assert.equal(calls.close, 1);
    assert.equal(press('Tab').defaultPrevented, false);
    assert.equal(calls.close, 2);
  });

  test('a closed listbox opens on navigation and activation keys only', () => {
    const { calls, press } = mount({ isOpen: false });
    for (const key of ['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Spacebar'])
      assert.equal(press(key).defaultPrevented, true, key);
    assert.equal(calls.open, 5);
    for (const key of ['Escape', 'Home', 'a', 'Tab'])
      assert.equal(press(key).defaultPrevented, false, key);
    assert.equal(calls.open, 5);
    assert.equal(calls.close, 0);
  });

  test('typeahead jumps to the next label with the typed prefix', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    assert.equal(h.current.activeIndex, 1);
    press('l');
    assert.equal(h.current.activeIndex, 2);
  });

  test('typeahead is case insensitive', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('C');
    assert.equal(h.current.activeIndex, 3);
  });

  test('typeahead wraps around the list and restarts after 500ms of silence', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 2, ...typeahead });
    press('b');
    assert.equal(h.current.activeIndex, 1);
    t.mock.timers.tick(499);
    press('l');
    assert.equal(h.current.activeIndex, 2);
    t.mock.timers.tick(500);
    press('b');
    assert.equal(h.current.activeIndex, 1);
  });

  test('every keystroke restarts the typeahead window', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    t.mock.timers.tick(400);
    press('l');
    t.mock.timers.tick(400);
    press('u');
    assert.equal(h.current.activeIndex, 2);
  });

  test('typeahead leaves the active option when nothing matches', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 2, ...typeahead });
    press('z');
    assert.equal(h.current.activeIndex, 2);
  });

  test('typeahead ignores modified keys and lists without labels', (t) => {
    fakeTimers(t);
    const labelled = mount({ selectedIndex: 0, ...typeahead });
    labelled.press('b', { ctrlKey: true });
    labelled.press('b', { metaKey: true });
    assert.equal(labelled.h.current.activeIndex, 0);
    const plain = mount({ selectedIndex: 0 });
    plain.press('b');
    assert.equal(plain.h.current.activeIndex, 0);
  });

  test('unmounting clears the typeahead timer', (t) => {
    fakeTimers(t);
    const { h, press } = mount({ selectedIndex: 0, ...typeahead });
    press('b');
    const clear = t.mock.method(globalThis, 'clearTimeout');
    h.unmount();
    assert.equal(clear.mock.callCount(), 1);
  });
});

describe('usePagination', () => {
  type Point = { clientX: number; clientY: number };
  const point = (clientX: number, clientY: number): Point => ({
    clientX,
    clientY
  });
  const touchEvent = (
    touches: Point[],
    changedTouches: Point[] = touches,
    defaultPrevented = false
  ) =>
    ({
      touches,
      changedTouches,
      defaultPrevented
    }) as unknown as ReactTouchEvent;

  const mount = (items = 25) => renderHook(() => usePagination(items, 10));

  function drag(
    h: { readonly current: PaginationState },
    from: Point,
    to: Point,
    between: (handlers: PaginationState['swipeHandlers']) => void = () => {}
  ) {
    actSync(() => {
      const handlers = h.current.swipeHandlers;
      handlers.onTouchStart(touchEvent([from]));
      between(handlers);
      handlers.onTouchEnd(touchEvent([], [to]));
    });
  }

  test('computes page counts including empty and zero page size', () => {
    const h = renderHook(
      ([items, per]: [number, number]) => usePagination(items, per),
      [25, 10] as [number, number]
    );
    assert.equal(h.current.pageCount, 3);
    h.rerender([30, 10]);
    assert.equal(h.current.pageCount, 3);
    h.rerender([31, 10]);
    assert.equal(h.current.pageCount, 4);
    h.rerender([0, 10]);
    assert.equal(h.current.pageCount, 1);
    h.rerender([3, 0]);
    assert.equal(h.current.pageCount, 3);
  });

  test('next and prev wrap around', () => {
    const h = mount();
    actSync(() => h.current.prev());
    assert.equal(h.current.page, 2);
    actSync(() => h.current.next());
    assert.equal(h.current.page, 0);
    actSync(() => h.current.next());
    actSync(() => h.current.next());
    assert.equal(h.current.page, 2);
  });

  test('goTo clamps to the valid page range', () => {
    const h = mount();
    actSync(() => h.current.goTo(99));
    assert.equal(h.current.page, 2);
    actSync(() => h.current.goTo(-4));
    assert.equal(h.current.page, 0);
    actSync(() => h.current.goTo(1));
    assert.equal(h.current.page, 1);
  });

  test('shrinking the item count pulls the page back into range', () => {
    const h = renderHook(
      (items: number) => usePagination(items, 10),
      25 as number
    );
    actSync(() => h.current.goTo(2));
    h.rerender(15);
    assert.equal(h.current.page, 1);
    h.rerender(0);
    assert.equal(h.current.page, 0);
  });

  test('a left swipe advances and a right swipe goes back', () => {
    const h = mount();
    drag(h, point(200, 100), point(100, 105));
    assert.equal(h.current.page, 1);
    drag(h, point(100, 100), point(300, 90));
    assert.equal(h.current.page, 0);
  });

  test('short and vertical gestures do not change the page', () => {
    const h = mount();
    drag(h, point(200, 100), point(170, 100));
    drag(h, point(200, 100), point(100, 250));
    assert.equal(h.current.page, 0);
  });

  test('a cancelled gesture does not change the page', () => {
    const h = mount();
    drag(h, point(200, 100), point(50, 100), (handlers) =>
      handlers.onTouchCancel()
    );
    assert.equal(h.current.page, 0);
  });

  test('a gesture that becomes multi-touch does not change the page', () => {
    const h = mount();
    drag(h, point(200, 100), point(50, 100), (handlers) =>
      handlers.onTouchMove(touchEvent([point(150, 100), point(10, 10)]))
    );
    assert.equal(h.current.page, 0);
  });

  test('a gesture that starts with several fingers does not change the page', () => {
    const h = mount();
    actSync(() => {
      const handlers = h.current.swipeHandlers;
      handlers.onTouchStart(touchEvent([point(200, 100), point(10, 10)]));
      handlers.onTouchEnd(touchEvent([], [point(50, 100)]));
    });
    assert.equal(h.current.page, 0);
  });

  test('a gesture handled by a child (default prevented) does not change the page', () => {
    const h = mount();
    actSync(() => {
      const handlers = h.current.swipeHandlers;
      handlers.onTouchStart(touchEvent([point(200, 100)]));
      handlers.onTouchEnd(touchEvent([], [point(50, 100)], true));
    });
    assert.equal(h.current.page, 0);
  });

  test('a swipe is single use: a second touch end without start does nothing', () => {
    const h = mount();
    drag(h, point(200, 100), point(50, 100));
    assert.equal(h.current.page, 1);
    actSync(() =>
      h.current.swipeHandlers.onTouchEnd(touchEvent([], [point(0, 100)]))
    );
    assert.equal(h.current.page, 1);
  });
});

describe('useTabKeyboard', () => {
  const TABS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  function mount(tabs = TABS) {
    const selected: string[] = [];
    const buttons = new Map(
      tabs.map((tab) => [tab.id, new FakeElement('button')])
    );
    const h = renderHook(
      (list: readonly { id: string }[]) =>
        useTabKeyboard(list, (id) => selected.push(id)),
      tabs
    );
    for (const [id, button] of buttons)
      h.current.register(id)(asElement<HTMLButtonElement>(button));
    const press = (key: string, from: string) => {
      const event = reactKeyEvent(key);
      actSync(() => h.current.onKeyDown(event, from));
      return event;
    };
    return { h, selected, buttons, press };
  }

  test('arrow keys move to the next and previous tab with wraparound', () => {
    const { selected, press } = mount();
    press('ArrowRight', 'a');
    press('ArrowDown', 'b');
    press('ArrowRight', 'c');
    press('ArrowLeft', 'a');
    press('ArrowUp', 'a');
    press('ArrowUp', 'b');
    assert.deepStrictEqual(selected, ['b', 'c', 'a', 'c', 'c', 'a']);
  });

  test('Home and End jump to the first and last tab', () => {
    const { selected, press } = mount();
    press('End', 'a');
    press('Home', 'c');
    assert.deepStrictEqual(selected, ['c', 'a']);
  });

  test('moving selects, focuses and scrolls the target tab into view', () => {
    const { buttons, press } = mount();
    const event = press('ArrowRight', 'a');
    const target = buttons.get('b');
    assert.equal(event.defaultPrevented, true);
    assert.equal(target?.focusCalls, 1);
    assert.deepStrictEqual(target?.scrollIntoViewCalls, [
      { block: 'nearest', inline: 'nearest' }
    ]);
    assert.equal(buttons.get('a')?.focusCalls, 0);
  });

  test('other keys and unknown tabs are ignored without preventing default', () => {
    const { selected, press } = mount();
    assert.equal(press('Enter', 'a').defaultPrevented, false);
    assert.equal(press('x', 'a').defaultPrevented, false);
    assert.equal(press('ArrowRight', 'missing').defaultPrevented, false);
    assert.deepStrictEqual(selected, []);
  });

  test('a single tab wraps onto itself', () => {
    const { selected, press } = mount([{ id: 'only' }]);
    press('ArrowRight', 'only');
    press('ArrowLeft', 'only');
    assert.deepStrictEqual(selected, ['only', 'only']);
  });

  test('an unregistered tab is still selected but cannot be focused', () => {
    const { h, selected, buttons, press } = mount();
    h.current.register('b')(null);
    press('ArrowRight', 'a');
    assert.deepStrictEqual(selected, ['b']);
    assert.equal(buttons.get('b')?.focusCalls, 0);
  });

  test('follows a changed tab list', () => {
    const { h, selected } = mount();
    h.rerender([{ id: 'a' }, { id: 'z' }]);
    actSync(() => h.current.onKeyDown(reactKeyEvent('End'), 'a'));
    assert.deepStrictEqual(selected, ['z']);
  });
});

describe('calendar helpers', () => {
  test('counts days in every kind of month including leap years', () => {
    assert.deepStrictEqual(
      [
        getDaysInMonth(2024, 1),
        getDaysInMonth(2023, 1),
        getDaysInMonth(1900, 1),
        getDaysInMonth(2000, 1),
        getDaysInMonth(2024, 0),
        getDaysInMonth(2024, 3),
        getDaysInMonth(2024, 11)
      ],
      [29, 28, 28, 29, 31, 30, 31]
    );
  });

  test('finds the weekday of the first of the month', () => {
    assert.deepStrictEqual(
      [
        getFirstDayOfMonth(2024, 0),
        getFirstDayOfMonth(2024, 1),
        getFirstDayOfMonth(2023, 9),
        getFirstDayOfMonth(2000, 0)
      ],
      [1, 4, 0, 6]
    );
  });

  test('formats dates as zero padded day/month/year', () => {
    assert.equal(formatDate(new Date(2024, 0, 5)), '05/01/2024');
    assert.equal(formatDate(new Date(2024, 11, 31).getTime()), '31/12/2024');
    assert.equal(formatDate('2024-03-09T12:00:00'), '09/03/2024');
  });

  test('exposes twelve month names and seven weekday headings', () => {
    assert.equal(MONTH_NAMES.length, 12);
    assert.equal(MONTH_NAMES[1], 'February');
    assert.deepStrictEqual(WEEK_DAYS, [
      'Su',
      'Mo',
      'Tu',
      'We',
      'Th',
      'Fr',
      'Sa'
    ]);
  });
});

describe('useCalendarState', () => {
  function mount(
    value: Date | string | number | null | undefined,
    isOpen = true
  ) {
    const grid = new FakeElement('div');
    for (let day = 1; day <= 31; day++)
      grid.append(new FakeElement('button', { 'data-day': String(day) }));
    const selected: number[] = [];
    const escapes = { count: 0 };
    const h = renderHook(
      (p: { isOpen: boolean }) =>
        useCalendarState({
          value,
          isOpen: p.isOpen,
          gridRef: refTo<HTMLElement>(grid),
          onSelect: (timestamp) => selected.push(timestamp),
          onEscape: () => escapes.count++
        }),
      { isOpen }
    );
    const view = () => ({
      year: h.current.year,
      month: h.current.month,
      day: h.current.focusedDay
    });
    const press = (key: string) => {
      const event = reactKeyEvent(key);
      actSync(() => h.current.onGridKeyDown(event));
      return event;
    };
    const focusedDay = () =>
      fakeDocument.activeElement?.getAttribute('data-day');
    return { h, grid, selected, escapes, view, press, focusedDay };
  }

  test('starts on the given date and focuses its day when open', () => {
    const c = mount(new Date(2024, 0, 31));
    assert.deepStrictEqual(c.view(), { year: 2024, month: 0, day: 31 });
    assert.equal(c.h.current.daysInMonth, 31);
    assert.equal(c.h.current.firstDay, 1);
    assert.equal(c.focusedDay(), '31');
  });

  test('accepts timestamps and date strings as the value', () => {
    assert.deepStrictEqual(mount(new Date(2023, 5, 9).getTime()).view(), {
      year: 2023,
      month: 5,
      day: 9
    });
    assert.deepStrictEqual(mount('2022-08-15T12:00:00').view(), {
      year: 2022,
      month: 7,
      day: 15
    });
  });

  test('defaults to today, including the leap day', (t) => {
    t.mock.timers.enable({
      apis: ['Date'],
      now: new Date(2024, 1, 29).getTime()
    });
    const c = mount(null);
    assert.deepStrictEqual(c.view(), { year: 2024, month: 1, day: 29 });
    assert.equal(c.h.current.daysInMonth, 29);
  });

  test('month navigation crosses year boundaries and leap months', () => {
    const c = mount(new Date(2023, 11, 15));
    actSync(() => c.h.current.nextMonth());
    assert.deepStrictEqual([c.h.current.year, c.h.current.month], [2024, 0]);
    actSync(() => c.h.current.nextMonth());
    assert.equal(c.h.current.daysInMonth, 29);
    actSync(() => c.h.current.previousMonth());
    actSync(() => c.h.current.previousMonth());
    assert.deepStrictEqual([c.h.current.year, c.h.current.month], [2023, 11]);
  });

  test('horizontal arrows roll over month and year boundaries', () => {
    const forward = mount(new Date(2024, 0, 31));
    forward.press('ArrowRight');
    assert.deepStrictEqual(forward.view(), { year: 2024, month: 1, day: 1 });
    const back = mount(new Date(2024, 0, 1));
    back.press('ArrowLeft');
    assert.deepStrictEqual(back.view(), { year: 2023, month: 11, day: 31 });
  });

  test('the leap day is reachable and the day after it is March 1', () => {
    const c = mount(new Date(2024, 1, 28));
    c.press('ArrowRight');
    assert.deepStrictEqual(c.view(), { year: 2024, month: 1, day: 29 });
    c.press('ArrowRight');
    assert.deepStrictEqual(c.view(), { year: 2024, month: 2, day: 1 });
    const common = mount(new Date(2023, 1, 28));
    common.press('ArrowRight');
    assert.deepStrictEqual(common.view(), { year: 2023, month: 2, day: 1 });
  });

  test('vertical arrows move by a week across months', () => {
    const down = mount(new Date(2024, 0, 31));
    down.press('ArrowDown');
    assert.deepStrictEqual(down.view(), { year: 2024, month: 1, day: 7 });
    const up = mount(new Date(2024, 0, 3));
    up.press('ArrowUp');
    assert.deepStrictEqual(up.view(), { year: 2023, month: 11, day: 27 });
  });

  test('PageDown and PageUp keep the day, clamped to the target month length', () => {
    const down = mount(new Date(2024, 0, 31));
    down.press('PageDown');
    assert.deepStrictEqual(down.view(), { year: 2024, month: 1, day: 29 });
    const up = mount(new Date(2024, 2, 31));
    up.press('PageUp');
    assert.deepStrictEqual(up.view(), { year: 2024, month: 1, day: 29 });
    const common = mount(new Date(2023, 2, 31));
    common.press('PageUp');
    assert.deepStrictEqual(common.view(), { year: 2023, month: 1, day: 28 });
  });

  test('PageDown and PageUp cross year boundaries', () => {
    const down = mount(new Date(2023, 11, 31));
    down.press('PageDown');
    assert.deepStrictEqual(down.view(), { year: 2024, month: 0, day: 31 });
    const up = mount(new Date(2024, 0, 31));
    up.press('PageUp');
    assert.deepStrictEqual(up.view(), { year: 2023, month: 11, day: 31 });
  });

  test('Home in a first week that starts in the previous month stops at day 1', () => {
    const c = mount(new Date(2024, 0, 3));
    c.press('Home');
    assert.equal(c.view().day, 1);
    c.press('Enter');
    assert.deepStrictEqual(c.selected, [new Date(2024, 0, 1).getTime()]);
  });

  test('Home and End go to the start and end of the week inside the month', () => {
    const middle = mount(new Date(2024, 0, 10));
    middle.press('End');
    assert.equal(middle.view().day, 13);
    middle.press('Home');
    assert.equal(middle.view().day, 7);
    const last = mount(new Date(2024, 0, 31));
    last.press('End');
    assert.equal(last.view().day, 31);
    const sunday = mount(new Date(2024, 0, 28));
    sunday.press('Home');
    assert.equal(sunday.view().day, 28);
  });

  test('Enter and Space select the focused day as a local timestamp', () => {
    const c = mount(new Date(2024, 0, 31));
    c.press('ArrowLeft');
    const enter = c.press('Enter');
    c.press(' ');
    assert.equal(enter.defaultPrevented, true);
    assert.deepStrictEqual(c.selected, [
      new Date(2024, 0, 30).getTime(),
      new Date(2024, 0, 30).getTime()
    ]);
  });

  test('selectDay selects the given day of the shown month', () => {
    const c = mount(new Date(2024, 1, 10));
    actSync(() => c.h.current.selectDay(29));
    assert.deepStrictEqual(c.selected, [new Date(2024, 1, 29).getTime()]);
  });

  test('Escape calls onEscape and unrelated keys are left alone', () => {
    const c = mount(new Date(2024, 0, 10));
    assert.equal(c.press('Escape').defaultPrevented, true);
    assert.equal(c.escapes.count, 1);
    assert.equal(c.press('a').defaultPrevented, false);
    assert.equal(c.press('Tab').defaultPrevented, false);
    assert.deepStrictEqual(c.view(), { year: 2024, month: 0, day: 10 });
    assert.deepStrictEqual(c.selected, []);
  });

  test('keyboard movement follows focus on the day buttons', () => {
    const c = mount(new Date(2024, 0, 31));
    c.press('ArrowLeft');
    assert.equal(c.focusedDay(), '30');
    c.press('ArrowDown');
    assert.equal(c.focusedDay(), '6');
  });

  test('opening focuses the selected day and nothing is focused while closed', () => {
    const c = mount(new Date(2024, 0, 31), false);
    assert.equal(fakeDocument.activeElement, null);
    c.h.rerender({ isOpen: true });
    assert.equal(c.focusedDay(), '31');
  });

  test('reopening on another month clamps the remembered day', () => {
    const c = mount(new Date(2024, 0, 31), false);
    c.h.rerender({ isOpen: true });
    actSync(() => c.h.current.nextMonth());
    c.h.rerender({ isOpen: false });
    c.h.rerender({ isOpen: true });
    assert.deepStrictEqual(c.view(), { year: 2024, month: 1, day: 29 });
    assert.equal(c.focusedDay(), '29');
  });

  test('reopening on the selected month returns to the selected day', () => {
    const c = mount(new Date(2024, 0, 31), false);
    c.h.rerender({ isOpen: true });
    c.press('ArrowUp');
    c.press('ArrowUp');
    assert.equal(c.view().day, 17);
    c.h.rerender({ isOpen: false });
    c.h.rerender({ isOpen: true });
    assert.equal(c.view().day, 31);
  });
});

describe('usePopoverCoords', () => {
  function setup(align: 'left' | 'right' = 'left') {
    const trigger = new FakeElement('button');
    const popover = new FakeElement('div');
    popover.offsetWidth = 200;
    popover.offsetHeight = 100;
    trigger.rect = {
      left: 100,
      right: 150,
      top: 20,
      bottom: 50,
      width: 50,
      height: 30
    };
    const triggerRef = refTo<HTMLElement>(trigger);
    const popoverRef = refTo<HTMLElement>(popover);
    const h = renderHook(
      (p: { isOpen: boolean; align: 'left' | 'right' }) =>
        usePopoverCoords(p.isOpen, p.align, triggerRef, popoverRef),
      { isOpen: true, align }
    );
    return { trigger, popover, h };
  }

  test('places a left aligned popover under the trigger', () => {
    const { h } = setup();
    assert.deepStrictEqual(h.current, { top: 58, left: 100 });
  });

  test('aligns the popover right edge with the trigger', () => {
    const { trigger, h } = setup('right');
    assert.deepStrictEqual(h.current, { top: 58, left: 8 });
    trigger.rect = { ...trigger.rect, right: 600 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 400 });
  });

  test('keeps the popover inside the right edge of the viewport', () => {
    const { trigger, h } = setup();
    trigger.rect = { ...trigger.rect, left: 900 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 816 });
  });

  test('keeps the popover inside the left edge of the viewport', () => {
    const { trigger, h } = setup();
    trigger.rect = { ...trigger.rect, left: -50 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 8 });
  });

  test('lifts the popover above the bottom edge of the viewport', () => {
    const { trigger, h } = setup();
    trigger.rect = { ...trigger.rect, bottom: 700 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 660, left: 100 });
  });

  test('never pushes the popover above the top margin', () => {
    const { popover, h } = setup();
    popover.offsetHeight = 800;
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 8, left: 100 });
  });

  test('recomputes on resize and on scroll of any ancestor', () => {
    const { trigger, h } = setup();
    fakeWindow.innerWidth = 250;
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('resize'));
    });
    assert.deepStrictEqual(h.current, { top: 58, left: 42 });
    trigger.rect = { ...trigger.rect, bottom: 80 };
    actSync(() => {
      fakeWindow.dispatchEvent(new Event('scroll'));
    });
    assert.deepStrictEqual(h.current, { top: 88, left: 42 });
  });

  test('clears the coordinates when closed and measures again when reopened', () => {
    const { h } = setup();
    h.rerender({ isOpen: false, align: 'left' });
    assert.equal(h.current, null);
    h.rerender({ isOpen: true, align: 'left' });
    assert.deepStrictEqual(h.current, { top: 58, left: 100 });
  });

  test('re-measures when the alignment changes', () => {
    const { h } = setup();
    h.rerender({ isOpen: true, align: 'right' });
    assert.deepStrictEqual(h.current, { top: 58, left: 8 });
  });

  test('stays unpositioned while the refs are empty', () => {
    const emptyRef = refTo(null);
    const h = renderHook(() =>
      usePopoverCoords(true, 'left', emptyRef, emptyRef)
    );
    assert.equal(h.current, null);
  });

  test('registers resize and capturing scroll listeners and removes them on unmount', () => {
    const { h } = setup();
    assert.deepStrictEqual(fakeWindow.activeListeners(), [
      'resize',
      'scroll:capture'
    ]);
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});

describe('useEscapeKey', () => {
  test('calls the latest handler for Escape only', () => {
    const calls: string[] = [];
    const h = renderHook(
      (handler: () => void) => useEscapeKey(handler),
      () => {
        calls.push('first');
      }
    );
    fakeWindow.dispatchEvent(keyEvent('a'));
    assert.equal(calls.length, 0);
    h.rerender(() => {
      calls.push('second');
    });
    fakeWindow.dispatchEvent(keyEvent('Escape'));
    assert.deepStrictEqual(calls, ['second']);
  });

  test('removes its listener on unmount', () => {
    const h = renderHook(() => useEscapeKey(() => {}));
    assert.deepStrictEqual(fakeWindow.activeListeners(), ['keydown']);
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});

describe('useEditorKeyboard', () => {
  function mount(enabled = true) {
    const calls: string[] = [];
    const record = (name: string) => () => calls.push(name);
    const actions: EditorKeyboardActions = {
      onFlip: record('flip'),
      onUndo: record('undo'),
      onRedo: record('redo'),
      onDelete: record('delete'),
      onEscape: record('escape')
    };
    const h = renderHook(
      (p: { actions: EditorKeyboardActions; enabled: boolean }) =>
        useEditorKeyboard(p.actions, { enabled: p.enabled }),
      { actions, enabled }
    );
    const send = (key: string, init?: Parameters<typeof keyEvent>[1]) => {
      const event = keyEvent(key, init);
      fakeWindow.dispatchEvent(event);
      return event;
    };
    return { h, calls, actions, send, record };
  }

  test('maps modifier shortcuts to undo and redo and prevents default', () => {
    const { calls, send } = mount();
    const events = [
      send('z', { ctrlKey: true }),
      send('Z', { metaKey: true }),
      send('z', { ctrlKey: true, shiftKey: true }),
      send('y', { ctrlKey: true }),
      send('Y', { metaKey: true })
    ];
    assert.deepStrictEqual(calls, ['undo', 'undo', 'redo', 'redo', 'redo']);
    assert.deepStrictEqual(
      events.map((event) => event.defaultPrevented),
      [true, true, true, true, true]
    );
  });

  test('maps plain keys to flip, delete and escape', () => {
    const { calls, send } = mount();
    const flip = send('f');
    send('F');
    const remove = send('Delete');
    send('Backspace');
    const escape = send('Escape');
    assert.deepStrictEqual(calls, [
      'flip',
      'flip',
      'delete',
      'delete',
      'escape'
    ]);
    assert.equal(flip.defaultPrevented, true);
    assert.equal(remove.defaultPrevented, true);
    assert.equal(escape.defaultPrevented, false);
  });

  test('ignores combinations that are not shortcuts', () => {
    const { calls, send } = mount();
    send('f', { ctrlKey: true });
    send('f', { altKey: true });
    send('Delete', { metaKey: true });
    send('Escape', { altKey: true });
    send('x');
    assert.deepStrictEqual(calls, []);
  });

  test('ignores events already handled, composing or typed into inputs', () => {
    const { calls, send } = mount();
    const handled = keyEvent('f');
    handled.preventDefault();
    fakeWindow.dispatchEvent(handled);
    send('f', { isComposing: true });
    send('f', { target: new FakeElement('input') });
    send('Delete', { target: new FakeElement('textarea') });
    assert.deepStrictEqual(calls, []);
    send('f', { target: new FakeElement('div') });
    assert.deepStrictEqual(calls, ['flip']);
  });

  test('missing actions are skipped but the key is still consumed', () => {
    const calls: string[] = [];
    const h = renderHook(() => useEditorKeyboard({}));
    const event = keyEvent('f');
    fakeWindow.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.deepStrictEqual(calls, []);
    h.unmount();
  });

  test('uses the latest actions without resubscribing', () => {
    const { h, calls, send } = mount();
    h.rerender({
      actions: { onFlip: () => calls.push('new flip') },
      enabled: true
    });
    assert.deepStrictEqual(fakeWindow.activeListeners(), ['keydown']);
    send('f');
    assert.deepStrictEqual(calls, ['new flip']);
  });

  test('does not listen while disabled and follows enabling and unmounting', () => {
    const { h, calls, actions, send } = mount(false);
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
    send('f');
    assert.deepStrictEqual(calls, []);
    h.rerender({ actions, enabled: true });
    send('f');
    assert.deepStrictEqual(calls, ['flip']);
    h.rerender({ actions, enabled: false });
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
    h.rerender({ actions, enabled: true });
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });
});

describe('useOutsideClick', () => {
  function mount(enabled = true) {
    const inside = new FakeElement('div');
    const child = new FakeElement('span');
    inside.append(child);
    const other = new FakeElement('div');
    const outside = new FakeElement('p');
    const calls: string[] = [];
    const refs = [refTo<HTMLElement>(inside), refTo<HTMLElement>(other)];
    const h = renderHook(
      (p: { handler: (event: Event) => void; enabled: boolean }) =>
        useOutsideClick(refs, p.handler, p.enabled),
      {
        handler: (event: Event) => {
          calls.push(event.type);
        },
        enabled
      }
    );
    const fire = (type: string, target: unknown, key?: string) => {
      const event =
        key === undefined ? new Event(type) : keyEvent(key, { type });
      Object.defineProperty(event, 'target', { value: target });
      fakeDocument.dispatchEvent(event);
    };
    return { h, calls, fire, child, inside, other, outside };
  }

  test('reports pointer and touch presses outside every ref', () => {
    const { calls, fire, outside } = mount();
    fire('mousedown', outside);
    fire('touchstart', outside);
    assert.deepStrictEqual(calls, ['mousedown', 'touchstart']);
  });

  test('ignores presses inside any ref, including descendants', () => {
    const { calls, fire, child, inside, other } = mount();
    fire('mousedown', inside);
    fire('mousedown', child);
    fire('touchstart', other);
    assert.deepStrictEqual(calls, []);
  });

  test('reports Escape from anywhere and ignores other keys', () => {
    const { calls, fire, child } = mount();
    fire('keydown', child, 'Escape');
    fire('keydown', child, 'Enter');
    assert.deepStrictEqual(calls, ['keydown']);
  });

  test('uses the latest handler', () => {
    const { h, fire, outside } = mount();
    const calls: string[] = [];
    h.rerender({ handler: () => calls.push('latest'), enabled: true });
    fire('mousedown', outside);
    assert.deepStrictEqual(calls, ['latest']);
  });

  test('is inert while disabled and cleans up on unmount', () => {
    const { h, calls, fire, outside } = mount(false);
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
    fire('mousedown', outside);
    assert.deepStrictEqual(calls, []);
    h.rerender({ handler: () => {}, enabled: true });
    assert.deepStrictEqual(fakeDocument.activeListeners(), [
      'keydown',
      'mousedown',
      'touchstart'
    ]);
    h.unmount();
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
  });
});

describe('useScrollLock', () => {
  const root = fakeDocument.documentElement;
  const body = fakeDocument.body;

  test('locks the page in place and restores everything when unlocked', () => {
    fakeWindow.scrollY = 120;
    root.clientWidth = 1000;
    root.offsetWidth = 1000;
    root.style.scrollbarGutter = 'auto';
    root.style.setProperty('--shell-viewport-width', '640px');
    const h = renderHook(
      (locked: boolean) => useScrollLock(locked),
      true as boolean
    );
    assert.deepStrictEqual(
      {
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        bodyOverflow: body.style.overflow,
        rootOverflow: root.style.overflow,
        gutter: root.style.scrollbarGutter,
        width: root.style.getPropertyValue('--shell-viewport-width'),
        rootModal: root.classList.contains('modal-open'),
        bodyModal: body.classList.contains('modal-open')
      },
      {
        position: 'fixed',
        top: '-120px',
        left: '0',
        right: '0',
        bodyOverflow: 'hidden',
        rootOverflow: 'hidden',
        gutter: 'stable',
        width: '1000px',
        rootModal: true,
        bodyModal: true
      }
    );
    h.rerender(false);
    assert.deepStrictEqual(
      {
        position: body.style.position,
        top: body.style.top,
        bodyOverflow: body.style.overflow,
        rootOverflow: root.style.overflow,
        gutter: root.style.scrollbarGutter,
        width: root.style.getPropertyValue('--shell-viewport-width'),
        rootModal: root.classList.contains('modal-open'),
        bodyModal: body.classList.contains('modal-open'),
        scrolled: fakeWindow.scrollToCalls
      },
      {
        position: '',
        top: '',
        bodyOverflow: '',
        rootOverflow: '',
        gutter: 'auto',
        width: '640px',
        rootModal: false,
        bodyModal: false,
        scrolled: [[0, 120]]
      }
    );
  });

  test('does not force a scrollbar gutter when there is no scrollbar', () => {
    root.clientWidth = 1024;
    root.offsetWidth = 1024;
    const h = renderHook(() => useScrollLock(true));
    assert.equal(root.style.scrollbarGutter, '');
    h.unmount();
    assert.equal(root.style.getPropertyValue('--shell-viewport-width'), '');
  });

  test('preserves the page width when a stable gutter is reserved', () => {
    root.clientWidth = 1024;
    root.offsetWidth = 1000;
    const h = renderHook(() => useScrollLock(true));
    assert.equal(
      root.style.getPropertyValue('--shell-viewport-width'),
      '1000px'
    );
    h.unmount();
  });

  test('blocks wheel and touch scrolling only while locked', () => {
    const h = renderHook(
      (locked: boolean) => useScrollLock(locked),
      true as boolean
    );
    const wheel = new Event('wheel', { cancelable: true });
    const touch = new Event('touchmove', { cancelable: true });
    fakeDocument.dispatchEvent(wheel);
    fakeDocument.dispatchEvent(touch);
    assert.deepStrictEqual(
      [wheel.defaultPrevented, touch.defaultPrevented],
      [true, true]
    );
    assert.deepStrictEqual(fakeDocument.activeListeners(), [
      'touchmove',
      'wheel'
    ]);
    h.rerender(false);
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
    const later = new Event('wheel', { cancelable: true });
    fakeDocument.dispatchEvent(later);
    assert.equal(later.defaultPrevented, false);
  });

  test('unmounting while locked releases the lock', () => {
    fakeWindow.scrollY = 40;
    const h = renderHook(() => useScrollLock(true));
    h.unmount();
    assert.equal(body.style.position, '');
    assert.equal(root.classList.contains('modal-open'), false);
    assert.deepStrictEqual(fakeWindow.scrollToCalls, [[0, 40]]);
  });

  test('an unlocked hook leaves the page untouched', () => {
    renderHook(() => useScrollLock(false));
    assert.equal(body.style.position, '');
    assert.deepStrictEqual(fakeWindow.scrollToCalls, []);
  });
});

describe('useCopyToClipboard', () => {
  test('flags the copy for 1.5 seconds after the clipboard accepts it', async (t) => {
    fakeTimers(t);
    const written: string[] = [];
    stubGlobal('navigator', {
      clipboard: {
        writeText: async (text: string) => {
          written.push(text);
        }
      }
    });
    const h = renderHook(() => useCopyToClipboard());
    assert.equal(h.current[0], false);
    await actAsync(async () => h.current[1]('fen text'));
    assert.deepStrictEqual(written, ['fen text']);
    assert.equal(h.current[0], true);
    advance(t, 1499);
    assert.equal(h.current[0], true);
    advance(t, 1);
    assert.equal(h.current[0], false);
  });

  test('stays unflagged and quiet when the clipboard rejects', async () => {
    stubGlobal('navigator', {
      clipboard: { writeText: async () => Promise.reject(new Error('denied')) }
    });
    const h = renderHook(() => useCopyToClipboard());
    await actAsync(async () => h.current[1]('x'));
    assert.equal(h.current[0], false);
  });
});

describe('stateFingerprint', () => {
  function stubSession(entries: Record<string, string> = {}) {
    const session = memoryStorage();
    for (const [key, value] of Object.entries(entries))
      session.setItem(key, value);
    stubGlobal('sessionStorage', session);
    return session;
  }

  test('hashes empty storage to the seed value', () => {
    stubSession();
    assert.equal(stateFingerprint(), (5381).toString(36));
  });

  test('is stable for identical content regardless of insertion order', () => {
    stubSession();
    storage.setItem('a', '1');
    storage.setItem('b', '2');
    const first = stateFingerprint();
    storage.clear();
    storage.setItem('b', '2');
    storage.setItem('a', '1');
    assert.equal(stateFingerprint(), first);
  });

  test('changes with any key, value or storage area', () => {
    stubSession();
    storage.setItem('a', '1');
    const base = stateFingerprint();
    storage.setItem('a', '2');
    const changedValue = stateFingerprint();
    storage.clear();
    storage.setItem('b', '1');
    const changedKey = stateFingerprint();
    storage.clear();
    stubSession({ a: '1' });
    const otherArea = stateFingerprint();
    assert.equal(new Set([base, changedValue, changedKey, otherArea]).size, 4);
  });

  test('does not confuse entry boundaries', () => {
    stubSession();
    storage.setItem('ab', 'c');
    const first = stateFingerprint();
    storage.clear();
    storage.setItem('a', 'bc');
    assert.notEqual(stateFingerprint(), first);
  });

  test('ignores the page snapshot entry', () => {
    stubSession();
    storage.setItem('a', '1');
    const base = stateFingerprint();
    storage.setItem(SNAPSHOT_KEY, 'volatile');
    assert.equal(stateFingerprint(), base);
  });
});
