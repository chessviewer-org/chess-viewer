import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { FetchClient } from '@/modules/auth/core/FetchClient';

import {
  captureConsole,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

import '@tests/support/domEnvironment';

const client = new FetchClient('https://api.test', 'anon');

function reply(body: string | null, status = 200) {
  const requests: Array<[string, RequestInit]> = [];
  stubGlobal('fetch', async (url: string, init: RequestInit) => {
    requests.push([url, init]);
    return new Response(body, { status });
  });
  return requests;
}

describe('API requests', () => {
  afterEach(restoreStubs);

  test('send JSON to the project and leave other addresses alone', async () => {
    const requests = reply('{"ok":true}');
    const { data, error } = await client.request('/x', 'POST', { a: 1 });
    await client.request('http://other.test/y', 'GET');
    assert.deepEqual([data, error], [{ ok: true }, null]);
    assert.deepEqual(
      requests.map(([url, { method, body }]) => [url, method, body]),
      [
        ['https://api.test/x', 'POST', '{"a":1}'],
        ['http://other.test/y', 'GET', null]
      ]
    );
  });

  test('replies keep their JSON meaning', async () => {
    for (const [body, expected] of [
      ['null', null],
      [' null\n', null],
      ['', null],
      ['0', 0],
      ['"text"', 'text'],
      ['plain text', 'plain text']
    ] as const) {
      reply(body);
      assert.equal((await client.get('/x')).data, expected, body);
    }
  });

  test('an empty 204 reply is never read', async () => {
    stubGlobal('fetch', async () => ({
      status: 204,
      ok: true,
      text: () => Promise.reject(new Error('read'))
    }));
    const { data, error } = await client.get('/x');
    assert.deepEqual([data, error], [null, null]);
  });

  test('error replies use the first text the server gave', async () => {
    const cases: Array<[string, string]> = [
      ['{"message":"a","msg":"c"}', 'a'],
      ['{"message":5,"error_description":"b"}', 'b'],
      ['{"msg":"c"}', 'c'],
      ['[]', 'An error occurred'],
      ['oops', 'An error occurred'],
      ['null', 'An error occurred']
    ];
    for (const [body, message] of cases) {
      reply(body, 400);
      assert.deepEqual((await client.get('/x')).error, {
        message,
        status: 400,
        code: '',
        details: '',
        hint: ''
      });
    }
    reply('{"code":"E1","details":"d","hint":"h"}', 409);
    assert.deepEqual((await client.get('/x')).error, {
      message: 'An error occurred',
      status: 409,
      code: 'E1',
      details: 'd',
      hint: 'h'
    });
  });

  test('a network failure is logged and returned with status 0', async (t) => {
    const logged = captureConsole(t, 'error');
    for (const [reason, message] of [
      [new Error('offline'), 'offline'],
      ['odd', 'Network Error']
    ] as const) {
      stubGlobal('fetch', () => Promise.reject(reason));
      assert.deepEqual((await client.get('/x')).error, {
        message,
        status: 0,
        code: '',
        details: '',
        hint: ''
      });
    }
    assert.equal(logged().length, 2);
    assert.match(logged()[0]!, /FetchClient error on GET \/x:/);
  });
});
