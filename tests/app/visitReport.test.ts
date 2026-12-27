import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { reportVisit } from '@/lib/platform/visitReport';

import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

const env = Reflect.get(globalThis, '__VITE_TEST_ENV__') as object;

let requests: { url: string; init: RequestInit }[];
let page: EventTarget & { visibilityState: string };

beforeEach(() => {
  requests = [];
  page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  stubProperty(env, 'VITE_DB_SEARCH_PROXY_URL', 'https://proxy.test');
  stubGlobal('document', page);
  stubGlobal('navigator', { webdriver: false });
  stubGlobal('fetch', (url: string, init: RequestInit) => {
    requests.push({ url, init });
    return Promise.reject(new Error('offline'));
  });
});

afterEach(restoreStubs);

describe('reportVisit', () => {
  test('a visible page sends one request without cookies, a page address or a body', () => {
    reportVisit();
    assert.deepEqual(requests, [
      {
        url: 'https://proxy.test/functions/v1/record-visit',
        init: {
          method: 'POST',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          keepalive: true
        }
      }
    ]);
  });

  test('a background tab is counted once, when it is first shown', () => {
    page.visibilityState = 'hidden';
    reportVisit();
    assert.equal(requests.length, 0);
    page.dispatchEvent(new Event('visibilitychange'));
    page.dispatchEvent(new Event('visibilitychange'));
    assert.equal(requests.length, 1);
  });

  test('an automated browser is not counted', () => {
    stubGlobal('navigator', { webdriver: true });
    reportVisit();
    assert.equal(requests.length, 0);
  });

  test('nothing is sent when the proxy is not configured', () => {
    stubProperty(env, 'VITE_DB_SEARCH_PROXY_URL', '');
    reportVisit();
    assert.equal(requests.length, 0);
  });
});
