import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { useSearchParams } from '@/lib/hooks/useSearchParams';
import {
  flushPendingWrites,
  trackPendingWrite
} from '@/lib/platform/pendingWrites';
import { WORKSPACE_DATABASE } from '@/lib/platform/workspaceStore';

import { navigations, page, visit } from '@tests/app/layoutSetup';
import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import {
  captureConsole,
  nextTask,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';
import { fakeDocument, fakeWindow, storage } from '@tests/support/uiStateEnv';

import { advance, failingStorage, fakeTimers } from './uiSetup';

const settle = async () => {
  for (let tick = 0; tick < 5; tick++) await actAsync(nextTask);
};

async function savedCopy(key: string, value: unknown) {
  const fake = installFakeIndexedDb();
  const writer = renderHook(() => useLocalStorage<unknown>(key, null));
  actSync(() => writer.current[1](value));
  writer.unmount();
  await settle();
  assert.deepEqual(fake.rows(WORKSPACE_DATABASE, 'values'), [
    { id: key, value: JSON.stringify(value) }
  ]);
  storage.clear();
}

const byKey = (first: string) =>
  renderHook((key: string) => useLocalStorage(key, 'first'), first);

describe('a stored value', () => {
  test('of another key never shows the value of the previous one', () => {
    storage.setItem('a', '"kept"');
    const h = byKey('a');
    assert.equal(h.current[0], 'kept');
    h.rerender('b');
    assert.equal(h.current[0], 'first');
    actSync(() => h.current[1]('changed'));
    assert.equal(h.current[0], 'changed');
    h.unmount();
    assert.equal(storage.getItem('a'), '"kept"');
    assert.equal(storage.getItem('b'), '"changed"');
  });

  test('of another key is changed and not read again', () => {
    storage.setItem('b', '"two"');
    const h = byKey('a');
    h.rerender('b');
    assert.equal(h.current[0], 'two');
    actSync(() => h.current[1]('three'));
    assert.equal(h.current[0], 'three');
    h.unmount();
  });

  test('of another key is restored from its copy', async () => {
    await savedCopy('b', 'copy');
    storage.setItem('a', '"kept"');
    const h = byKey('a');
    h.rerender('b');
    await settle();
    assert.equal(h.current[0], 'copy');
    h.unmount();
  });

  test('that was never saved leaves the storage alone', async () => {
    installFakeIndexedDb();
    const h = byKey('a');
    await settle();
    assert.equal(storage.getItem('a'), null);
    assert.equal(h.current[0], 'first');
    h.unmount();
  });

  test('is not restored after its page was left', async () => {
    await savedCopy('a', 'copy');
    const h = byKey('a');
    h.unmount();
    await settle();
    assert.equal(storage.getItem('a'), null);
  });

  test('is shown even when the restored copy cannot be written', async (t) => {
    await savedCopy('a', 'copy');
    const errors = captureConsole(t, 'error');
    stubProperty(fakeWindow, 'localStorage', failingStorage(new Error('boom')));
    const h = byKey('a');
    await settle();
    assert.equal(h.current[0], 'copy');
    assert.deepEqual(errors(), ['Error restoring a: Error: boom']);
    h.unmount();
  });

  test('is written once, by the timer or by leaving the page', (t) => {
    fakeTimers(t);
    const h = byKey('a');
    actSync(() => h.current[1]('timer'));
    advance(t, 300);
    assert.equal(storage.getItem('a'), '"timer"');
    storage.clear();
    flushPendingWrites();
    assert.equal(storage.getItem('a'), null);
    actSync(() => h.current[1]('left'));
    flushPendingWrites();
    assert.equal(storage.getItem('a'), '"left"');
    storage.clear();
    advance(t, 300);
    h.unmount();
    assert.equal(storage.getItem('a'), null);
  });
});

describe('a tracked write', () => {
  test('is flushed on demand and one last time when it is released', () => {
    let writes = 0;
    const release = trackPendingWrite(() => void writes++);
    flushPendingWrites();
    assert.equal(writes, 1);
    release();
    assert.equal(writes, 2);
    flushPendingWrites();
    assert.equal(writes, 2);
  });
});

describe('useSearchParams', () => {
  test('follows a new path as well as its own changes', () => {
    visit('pushState', '/docs?tab=fen');
    const h = renderHook(() => useSearchParams()[0].get('tab'));
    assert.equal(h.current, 'fen');
    actSync(() => visit('pushState', '/export'));
    assert.equal(h.current, null);
    h.unmount();
  });

  test('animates a new entry unless it is told not to', () => {
    let animated = 0;
    stubProperty(fakeDocument, 'startViewTransition', ((update: () => void) => {
      animated++;
      update();
    }) as never);
    stubGlobal('matchMedia', undefined);
    const h = renderHook(() => useSearchParams());
    const set = (tab: string, options?: { transition: boolean }) =>
      actSync(() => h.current[1]({ tab }, options));
    set('a');
    assert.equal(animated, 1);
    set('b', { transition: true });
    assert.equal(animated, 2);
    set('c', { transition: false });
    assert.equal(animated, 2);
    assert.equal(page.search, '?tab=c');
    assert.deepEqual(navigations, [
      'pushState /?tab=a',
      'pushState /?tab=b',
      'pushState /?tab=c'
    ]);
    h.unmount();
  });
});
