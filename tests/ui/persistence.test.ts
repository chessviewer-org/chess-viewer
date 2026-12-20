import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { countNoun } from '@/lib/utils/plural';
import { SNAPSHOT_KEY, stateFingerprint } from '@/lib/utils/stateFingerprint';
import { useThemePresets } from '@/modules/appearance/hooks/useThemePresets';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { memoryStorage, nextTask, stubGlobal } from '@tests/support/globals';
import { storage } from '@tests/support/uiStateEnv';

import './uiSetup';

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

describe('countNoun', () => {
  test('uses the singular only for exactly one', () => {
    assert.deepEqual(
      [0, 1, 2, 39].map((count) => countNoun(count, 'position')),
      ['0 positions', '1 position', '2 positions', '39 positions']
    );
  });
});

describe('useThemePresets', () => {
  const KEY = 'custom-theme-presets';
  const local = {
    id: 1,
    name: 'Local',
    light: '#eeeeee',
    dark: '#222222',
    timestamp: 1
  };
  const cloud = {
    id: 2,
    name: 'Cloud',
    light: '#ffffff',
    dark: '#000000',
    timestamp: 2
  };

  test('loads local presets and lets a different cloud copy replace them', async (t) => {
    storage.setItem(KEY, JSON.stringify([local]));
    t.mock.method(syncStorage, 'get', async () => ({
      value: JSON.stringify([cloud])
    }));
    const h = renderHook(useThemePresets);
    assert.deepEqual(h.current.customPresets, [local]);
    await actAsync(nextTask);
    assert.deepEqual(h.current.customPresets, [cloud]);
    assert.equal(storage.getItem(KEY), JSON.stringify([cloud]));
    h.unmount();
  });

  test('an identical, unreadable or missing cloud copy keeps the local presets', async (t) => {
    storage.setItem(KEY, JSON.stringify([local]));
    const replies = [
      { value: JSON.stringify([local]) },
      { value: '{broken' },
      null
    ];
    t.mock.method(syncStorage, 'get', async () => replies.shift() ?? null);
    for (let run = 0; run < 3; run++) {
      const h = renderHook(useThemePresets);
      await actAsync(nextTask);
      assert.deepEqual(h.current.customPresets, [local], String(run));
      h.unmount();
    }
    storage.setItem(KEY, '{not json');
    const broken = renderHook(useThemePresets);
    await actAsync(nextTask);
    assert.deepEqual(broken.current.customPresets, []);
    broken.unmount();
  });

  test('saving, renaming and deleting write locally and to the cloud', async (t) => {
    t.mock.method(syncStorage, 'get', async () => null);
    const pushed = t.mock.method(syncStorage, 'set', async () => 'ok' as const);
    t.mock.method(Date, 'now', () => 500);
    const h = renderHook(useThemePresets);
    await actAsync(nextTask);
    actSync(() => h.current.savePreset('Sea', '#aaccee', '#113355'));
    const saved = {
      id: 500,
      name: 'Sea',
      light: '#aaccee',
      dark: '#113355',
      timestamp: 500
    };
    assert.deepEqual(h.current.customPresets, [saved]);
    actSync(() => h.current.updatePreset(500, { name: 'Ocean' }));
    actSync(() => h.current.updatePreset(999, { name: 'Nobody' }));
    assert.deepEqual(h.current.customPresets, [{ ...saved, name: 'Ocean' }]);
    actSync(() => h.current.deletePreset(500));
    assert.deepEqual(h.current.customPresets, []);
    assert.equal(storage.getItem(KEY), '[]');
    assert.deepEqual(
      pushed.mock.calls.map(({ arguments: [key, value] }) => [
        key,
        JSON.parse(value as string).map(
          (preset: { name: string }) => preset.name
        )
      ]),
      [
        [KEY, ['Sea']],
        [KEY, ['Ocean']],
        [KEY, ['Ocean']],
        [KEY, []]
      ]
    );
    h.unmount();
  });
});
