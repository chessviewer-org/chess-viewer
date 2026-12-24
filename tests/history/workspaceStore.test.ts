import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  isStorageNearlyFull,
  STORAGE_FULL_EVENT
} from '@/lib/platform/storageHealth';
import {
  forgetWorkspace,
  forgetWorkspaceValues,
  mirrorWorkspaceValue,
  readWorkspaceValue,
  WORKSPACE_DATABASE
} from '@/lib/platform/workspaceStore';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';
import {
  captureConsole,
  nextTask,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

let database: FakeIndexedDb;
let kept = 0;

async function mirror(key: string, value: string) {
  mirrorWorkspaceValue(key, value);
  for (let turn = 0; turn < 10; turn++) await nextTask();
}
const read = (keys: string[]) => Promise.all(keys.map(readWorkspaceValue));

describe('workspace copy on the device', () => {
  beforeEach(() => {
    database = installFakeIndexedDb();
    stubGlobal('window', new EventTarget());
    stubGlobal('navigator', {
      storage: {
        persist: async () => {
          kept++;
          return true;
        }
      }
    });
  });
  afterEach(restoreStubs);

  test('values are kept, replaced and asked to stay once', async () => {
    await mirror('a', '1');
    await mirror('a', '2');
    assert.deepEqual(await read(['a', 'b']), ['2', null]);
    assert.equal(kept, 1);
  });

  test('only the named values are forgotten', async () => {
    for (const key of ['a', 'b', 'c', 'd']) await mirror(key, key);
    await forgetWorkspaceValues([]);
    assert.equal(database.rows(WORKSPACE_DATABASE, 'values').length, 4);
    await forgetWorkspaceValues(['a']);
    assert.deepEqual(await read(['a', 'b']), [null, 'b']);
    await forgetWorkspaceValues(['b', 'c']);
    assert.deepEqual(await read(['a', 'b', 'c', 'd']), [null, null, null, 'd']);
    await forgetWorkspace();
    assert.deepEqual(await read(['d']), [null]);
  });

  test('a browser without a database keeps nothing and does not fail', async () => {
    stubGlobal('indexedDB', undefined);
    await mirror('a', '1');
    await forgetWorkspaceValues(['a']);
    await forgetWorkspace();
    assert.deepEqual(await read(['a']), [null]);
  });

  test('a full disk warns the user, another failure is logged', async (t) => {
    const errors = captureConsole(t, 'error');
    let warned = 0;
    window.addEventListener(STORAGE_FULL_EVENT, () => warned++);
    const failWith = (name: string) =>
      stubGlobal('indexedDB', {
        open() {
          throw Object.assign(new Error('broken'), { name });
        }
      });
    failWith('QuotaExceededError');
    await mirror('a', '1');
    assert.deepEqual([warned, errors().length], [1, 0]);
    failWith('UnknownError');
    await mirror('a', '1');
    assert.equal(warned, 1);
    assert.match(errors()[0]!, /^Could not keep a on this device: /);
  });

  test('storage is nearly full from ninety percent', async () => {
    const nearly = (estimate?: () => Promise<StorageEstimate>) => {
      stubGlobal('navigator', { storage: { ...(estimate && { estimate }) } });
      return isStorageNearlyFull();
    };
    assert.equal(await nearly(async () => ({ usage: 90, quota: 100 })), true);
    assert.equal(await nearly(async () => ({ usage: 89, quota: 100 })), false);
    assert.equal(await nearly(async () => ({ usage: 5, quota: 0 })), false);
    assert.equal(await nearly(async () => ({ usage: 5 })), false);
    assert.equal(await nearly(async () => ({ quota: 1 })), false);
    assert.equal(await nearly(), false);
    assert.equal(await nearly(() => Promise.reject(new Error('no'))), false);
  });
});
