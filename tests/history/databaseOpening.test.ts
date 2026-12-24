import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import {
  closeDatabase,
  dirtyRecord,
  openNamed
} from '@/modules/history/store/historyDbCore';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

type Request = Partial<Record<`on${string}`, () => void>> & {
  result: { close: () => void; onversionchange?: () => void };
};

function fakeDatabase() {
  const opened: Array<[string, number]> = [];
  const requests: Request[] = [];
  let closed = 0;
  stubGlobal('indexedDB', {
    open(name: string, version: number) {
      opened.push([name, version]);
      const request: Request = { result: { close: () => closed++ } };
      requests.push(request);
      return request;
    }
  });
  return { opened, requests, closed: () => closed };
}

describe('opening the history database', () => {
  afterEach(restoreStubs);

  test('one connection is shared until it is closed', async () => {
    const { opened, requests, closed } = fakeDatabase();
    const first = openNamed('shared');
    assert.equal(openNamed('shared'), first);
    requests[0]!['onsuccess']!();
    assert.equal(await first, requests[0]!.result);
    assert.deepEqual(opened, [['shared', 2]]);
    await closeDatabase('shared');
    assert.equal(closed(), 1);
    await closeDatabase('shared');
    assert.equal(closed(), 1);
    void openNamed('shared');
    assert.equal(opened.length, 2);
  });

  test('a newer version in another tab closes this connection', async () => {
    const { opened, requests, closed } = fakeDatabase();
    const first = openNamed('newer');
    requests[0]!['onsuccess']!();
    await first;
    requests[0]!.result.onversionchange!();
    assert.equal(closed(), 1);
    void openNamed('newer');
    assert.equal(opened.length, 2);
  });

  for (const event of ['onerror', 'onblocked'] as const)
    test(`${event} gives no database and the next call tries again`, async () => {
      const { opened, requests } = fakeDatabase();
      const first = openNamed(event);
      requests[0]![event]!();
      assert.equal(await first, null);
      void openNamed(event);
      assert.equal(opened.length, 2);
    });

  test('a browser that refuses to open gives no database and is asked again', async () => {
    stubGlobal('indexedDB', {
      open() {
        throw new Error('SecurityError');
      }
    });
    assert.equal(await openNamed('refused'), null);
    const { opened } = fakeDatabase();
    void openNamed('refused');
    assert.equal(opened.length, 1);
  });

  test('a changed card is marked for sending with a new token', () => {
    assert.deepEqual(dirtyRecord(5), {
      id: 5,
      version: 0,
      dirty: true,
      token: 1
    });
    const sent = { id: 5, version: 3, dirty: false, token: 7 };
    assert.deepEqual(dirtyRecord(5, sent), {
      id: 5,
      version: 3,
      dirty: true,
      token: 8
    });
  });
});
