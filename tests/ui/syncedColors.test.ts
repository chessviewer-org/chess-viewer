import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { logger } from '@/lib/platform/logger';
import {
  useSyncedBoardColors,
  useTheme
} from '@/modules/appearance/hooks/useTheme';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import {
  deferred,
  nextTask,
  restoreStubs,
  stubProperty
} from '@tests/support/globals';

import '@tests/support/domEnvironment';

const LIGHT = 'chess-light-square';
const DARK = 'chess-dark-square';

describe('board colours shared between tabs', () => {
  beforeEach(() => localStorage.clear());
  afterEach(restoreStubs);

  function mount() {
    const seen: string[][] = [];
    const light = (color: string) => seen.push(['light', color]);
    const dark = (color: string) => seen.push(['dark', color]);
    const hook = renderHook(() => useSyncedBoardColors(light, dark));
    return { seen, hook };
  }

  test('reads both colours and falls back from invalid ones', () => {
    localStorage.setItem(LIGHT, '"#ABCDEF"');
    localStorage.setItem(DARK, '"red"');
    const { seen, hook } = mount();
    assert.deepEqual(
      seen.map(([side, color]) => [side, color!.toLowerCase()]),
      [
        ['light', '#abcdef'],
        ['dark', '#b58863']
      ]
    );
    hook.unmount();
  });

  test('follows other tabs and returning to the page until unmounted', () => {
    const { seen, hook } = mount();
    assert.deepEqual(seen, []);
    localStorage.setItem(LIGHT, '"#111111"');
    window.dispatchEvent(new Event('storage'));
    assert.deepEqual(seen, [['light', '#111111']]);
    stubProperty(document, 'visibilityState', 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(seen.length, 1);
    stubProperty(document, 'visibilityState', 'visible');
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(seen.length, 2);
    hook.unmount();
    window.dispatchEvent(new Event('storage'));
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(seen.length, 2);
  });
});

describe('saved board theme', () => {
  const KEY = 'chess-theme';

  beforeEach(() => localStorage.clear());

  test('starts locally, prefers the cloud and saves a change once', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    localStorage.setItem(KEY, '{"light":"#111111","dark":"nope"}');
    t.mock.method(syncStorage, 'read', async () => ({
      value: '{"light":"#222222","dark":"#333333"}'
    }));
    const pushed = t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    const hook = renderHook(() => useTheme());
    assert.deepEqual(
      [hook.current.lightSquare, hook.current.darkSquare],
      ['#111111', '#b58863']
    );
    await actAsync(() => nextTask());
    assert.deepEqual(
      [hook.current.lightSquare, hook.current.darkSquare],
      ['#222222', '#333333']
    );
    actSync(() => hook.current.setDarkSquare('#444444'));
    t.mock.timers.tick(499);
    assert.equal(pushed.mock.callCount(), 0);
    t.mock.timers.tick(1);
    const saved = '{"light":"#222222","dark":"#444444"}';
    assert.equal(localStorage.getItem(KEY), saved);
    assert.deepEqual(
      pushed.mock.calls.map((call) => call.arguments),
      [[KEY, saved]]
    );
    hook.unmount();
  });

  test('never sends the shown theme back, whether the cloud answered or not', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const log = t.mock.method(logger, 'error', () => {});
    const pushed = t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    const local = '{"light":"#111111","dark":"#121212"}';
    const cloud = '{"light":"#222222","dark":"#333333"}';
    const open = async (read: () => Promise<{ value: string } | null>) => {
      localStorage.setItem(KEY, local);
      t.mock.method(syncStorage, 'read', read);
      const hook = renderHook(() => useTheme());
      await actAsync(() => nextTask());
      t.mock.timers.tick(500);
      return hook;
    };
    const answered = await open(async () => ({ value: cloud }));
    assert.equal(localStorage.getItem(KEY), cloud);
    answered.unmount();
    const offline = await open(() => Promise.reject(new Error('offline')));
    assert.equal(localStorage.getItem(KEY), local);
    assert.equal(log.mock.callCount(), 1);
    assert.equal(pushed.mock.callCount(), 0);
    actSync(() => offline.current.setLightSquare('#555555'));
    t.mock.timers.tick(500);
    assert.deepEqual(
      pushed.mock.calls.map((call) => call.arguments),
      [[KEY, '{"light":"#555555","dark":"#121212"}']]
    );
    offline.unmount();
    const empty = await open(async () => null);
    assert.deepEqual(pushed.mock.calls.at(-1)!.arguments, [KEY, local]);
    empty.unmount();
  });

  test('writes nothing until the cloud has answered', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const reply = deferred<null>();
    t.mock.method(syncStorage, 'read', () => reply.promise);
    t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    const hook = renderHook(() => useTheme());
    t.mock.timers.tick(5000);
    assert.equal(localStorage.getItem(KEY), null);
    reply.resolve(null);
    await actAsync(() => nextTask());
    t.mock.timers.tick(500);
    assert.equal(
      localStorage.getItem(KEY),
      '{"light":"#f0d9b5","dark":"#b58863"}'
    );
    hook.unmount();
  });

  test('a browser without storage still gets the cloud theme and says why', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const log = t.mock.method(logger, 'error', () => {});
    t.mock.method(syncStorage, 'read', async () => ({
      value: '{"light":"#222222","dark":"#333333"}'
    }));
    const blocked = () => {
      throw new Error('blocked');
    };
    t.mock.method(localStorage, 'getItem', blocked);
    t.mock.method(localStorage, 'setItem', blocked);
    const hook = renderHook(() => useTheme());
    await actAsync(() => nextTask());
    t.mock.timers.tick(500);
    assert.equal(hook.current.lightSquare, '#222222');
    assert.deepEqual(
      log.mock.calls.map((call) => call.arguments[0]),
      ['Failed to load theme:', 'Failed to save theme:']
    );
    hook.unmount();
  });
});
