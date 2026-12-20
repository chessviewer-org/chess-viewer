import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  isQuotaError,
  isStorageNearlyFull,
  keepStorageOnDevice,
  reportStorageFailure,
  STORAGE_FULL_EVENT
} from '@/lib/platform/storageHealth';

import { stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const withStorage = (storage: unknown) =>
  stubProperty(navigator, 'storage', storage);

describe('storage health', () => {
  test('quota errors are recognised by name across browsers', () => {
    const named = (name: string) => Object.assign(new Error('x'), { name });
    assert.equal(isQuotaError(named('QuotaExceededError')), true);
    assert.equal(isQuotaError(named('NS_ERROR_DOM_QUOTA_REACHED')), true);
    assert.equal(isQuotaError(named('TypeError')), false);
    assert.equal(isQuotaError({ name: 'QuotaExceededError' }), false);
  });

  test('a full storage is announced and other failures are logged', (t) => {
    const log = t.mock.method(console, 'error', () => {});
    let full = 0;
    const onFull = () => {
      full += 1;
    };
    window.addEventListener(STORAGE_FULL_EVENT, onFull);
    reportStorageFailure(
      'save',
      Object.assign(new Error('x'), { name: 'QuotaExceededError' })
    );
    const other = new Error('denied');
    reportStorageFailure('save', other);
    window.removeEventListener(STORAGE_FULL_EVENT, onFull);
    assert.equal(full, 1);
    assert.deepEqual(
      log.mock.calls.map((call) => call.arguments),
      [['save:', other]]
    );
  });

  test('storage is nearly full from 90% of a known quota', async () => {
    const estimate = (value: unknown) =>
      withStorage({ estimate: async () => value });
    estimate({ usage: 90, quota: 100 });
    assert.equal(await isStorageNearlyFull(), true);
    estimate({ usage: 89, quota: 100 });
    assert.equal(await isStorageNearlyFull(), false);
    estimate({ usage: 5 });
    assert.equal(await isStorageNearlyFull(), false);
    estimate(undefined);
    assert.equal(await isStorageNearlyFull(), false);
    withStorage({});
    assert.equal(await isStorageNearlyFull(), false);
    withStorage(undefined);
    assert.equal(await isStorageNearlyFull(), false);
    withStorage({
      estimate: async () => {
        throw new Error('blocked');
      }
    });
    assert.equal(await isStorageNearlyFull(), false);
  });

  test('persistent storage is requested once and a refusal is ignored', async () => {
    let requests = 0;
    withStorage({
      persist: async () => {
        requests += 1;
        throw new Error('refused');
      }
    });
    keepStorageOnDevice();
    keepStorageOnDevice();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(requests, 1);
  });
});
