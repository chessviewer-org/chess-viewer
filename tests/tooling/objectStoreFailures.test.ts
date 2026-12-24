import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import {
  deleteObjectDatabase,
  withObjectStore
} from '@/lib/platform/objectStore';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs, stubGlobal } from '@tests/support/globals';

type Outcome = 'onsuccess' | 'onerror' | 'onblocked';

function answer(outcome: Outcome, error: Error | null = null) {
  const respond = () => {
    const request: Partial<Record<Outcome, () => void>> & {
      error: Error | null;
    } = { error };
    queueMicrotask(() => request[outcome]?.());
    return request;
  };
  stubGlobal('indexedDB', { open: respond, deleteDatabase: respond });
}

const put = (value: unknown) =>
  withObjectStore('notes', 'values', 'readwrite', (store) => store.put(value));

describe('object store failures', () => {
  afterEach(restoreStubs);

  test('a database that cannot be opened rejects with the reason', async () => {
    const denied = new Error('denied');
    answer('onerror', denied);
    await assert.rejects(put({ id: 'a' }), denied);
    answer('onblocked');
    await assert.rejects(put({ id: 'a' }), { message: 'notes is blocked.' });
  });

  test('deleting settles when blocked and reports a real error', async () => {
    answer('onsuccess');
    assert.equal(await deleteObjectDatabase('notes'), undefined);
    answer('onblocked');
    assert.equal(await deleteObjectDatabase('notes'), undefined);
    const denied = new Error('denied');
    answer('onerror', denied);
    await assert.rejects(deleteObjectDatabase('notes'), denied);
  });

  test('a refused write rejects and leaves the stored value alone', async () => {
    const database = installFakeIndexedDb();
    assert.equal(await put({ id: 'a', text: 'old' }), 'a');
    const full = new Error('full');
    database.failWrites('notes', full);
    await assert.rejects(put({ id: 'a', text: 'new' }), full);
    assert.deepEqual(database.rows('notes', 'values'), [
      { id: 'a', text: 'old' }
    ]);
  });
});
