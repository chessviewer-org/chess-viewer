import assert from 'node:assert/strict';
import { beforeEach, describe, test, type TestContext } from 'node:test';

import {
  REDUCED_MOTION_CHANGE_EVENT,
  REDUCED_MOTION_STORAGE_KEY
} from '@/lib/preferences/reducedMotion';
import {
  isFollowingSystem,
  readThemeModePreference,
  resolveThemeMode,
  systemThemeMode,
  THEME_MODE_CHANGE_EVENT,
  THEME_MODE_STORAGE_KEY
} from '@/lib/preferences/themeMode';
import {
  useReducedMotionPreference,
  useReducedMotionSetting
} from '@/modules/appearance/hooks/useMotionPreferences';
import {
  useThemeMode,
  useThemeModeSync
} from '@/modules/appearance/hooks/useThemeMode';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import {
  captureConsole,
  deferred,
  nextTask,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';
import {
  fakeDocument,
  fakeWindow,
  media,
  storage
} from '@tests/support/uiStateEnv';

import { fakeTimers } from './uiSetup';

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

  test('a choice that cannot be saved still counts for this visit', (t) => {
    const errors = captureConsole(t, 'error');
    const h = renderHook(() => useThemeMode());
    const before = h.current[0];
    const next = before === 'light' ? 'dark' : 'light';
    t.mock.method(storage, 'setItem', () => {
      throw new Error('full');
    });
    actSync(() => h.current[1](next));
    assert.equal(h.current[0], next);
    assert.equal(errors().length, 1);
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
  beforeEach(() => {
    stubGlobal('requestIdleCallback', (run: () => void) => {
      run();
      return 0;
    });
    stubGlobal('cancelIdleCallback', () => {});
  });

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
