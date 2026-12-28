import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import { useAppTheme } from '@/app/theme/hooks/useAppTheme';
import { REDUCED_MOTION_STORAGE_KEY } from '@/lib/preferences/reducedMotion';
import {
  THEME_MODE_CHANGE_EVENT,
  THEME_MODE_STORAGE_KEY
} from '@/lib/preferences/themeMode';
import { syncStorage } from '@/modules/auth/storage/syncStorage';
import { useNotifications } from '@/ui/hooks/useNotifications';

import { actSync, renderHook } from '@tests/support/dom';
import { deferred, nextTask, stubProperty } from '@tests/support/globals';
import {
  fakeDocument,
  fakeWindow,
  media,
  storage
} from '@tests/support/uiStateEnv';

import { advance, fakeTimers } from './uiSetup';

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
