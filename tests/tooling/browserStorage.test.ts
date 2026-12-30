import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { localStore, tabStore } from '@/lib/platform/browserStorage';
import { STORAGE_FULL_EVENT } from '@/lib/platform/storageHealth';

import {
  captureConsole,
  memoryStorage,
  restoreStubs,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';

function blockedStorage(error: Error) {
  const fail = () => {
    throw error;
  };
  return { getItem: fail, setItem: fail, removeItem: fail };
}

describe('browser storage', () => {
  afterEach(restoreStubs);

  test('each store reads, writes and removes in its own storage', () => {
    const local = stubGlobal('localStorage', memoryStorage());
    const tab = stubGlobal('sessionStorage', memoryStorage());
    assert.equal(localStore.set('key', 'device'), true);
    assert.equal(tabStore.set('key', 'tab'), true);
    assert.deepEqual(
      [local.getItem('key'), tab.getItem('key')],
      ['device', 'tab']
    );
    assert.deepEqual(
      [localStore.get('key'), tabStore.get('key')],
      ['device', 'tab']
    );
    localStore.remove('key');
    assert.deepEqual(
      [localStore.get('key'), tabStore.get('key')],
      [null, 'tab']
    );
  });

  test('a blocked storage reads as empty and reports lost local writes', (t) => {
    const errors = captureConsole(t, 'error');
    const blocked = blockedStorage(new Error('blocked'));
    stubGlobal('localStorage', blocked);
    stubGlobal('sessionStorage', blocked);
    for (const store of [localStore, tabStore]) {
      assert.equal(store.get('key'), null);
      assert.equal(store.set('key', 'value'), false);
      store.remove('key');
    }
    assert.deepEqual(errors(), [
      'Could not save key: Error: blocked',
      'Could not remove key: Error: blocked'
    ]);
  });

  test('a full device asks the user to free space', () => {
    const target = stubGlobal('window', new EventTarget());
    let warnings = 0;
    target.addEventListener(STORAGE_FULL_EVENT, () => warnings++);
    const full = new Error('full');
    stubProperty(full, 'name', 'QuotaExceededError');
    stubGlobal('localStorage', blockedStorage(full));
    assert.equal(localStore.set('key', 'value'), false);
    assert.equal(warnings, 1);
  });

  test('a browser that forbids storage access altogether is survived', () => {
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      get() {
        throw new Error('denied');
      }
    });
    assert.equal(tabStore.get('key'), null);
    assert.equal(tabStore.set('key', 'value'), false);
  });
});
