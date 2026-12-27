import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { afterEach, before, beforeEach, describe, mock, test } from 'node:test';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

interface VisitorModule {
  visitorNetwork: (ip: string) => string | null;
  isAutomated: (userAgent: string | null) => boolean;
}

type Handler = (req: Request) => Promise<Response>;

const HANDLER_MODULE = '@functions/record-visit/index.ts';
const VISITOR_MODULE = '@functions/record-visit/visitor.ts';
const BROWSER =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/158.0 Safari/537.36';
const ENV: Record<string, string> = {
  PROXY_SHARED_SECRET: 'proxy-secret',
  IP_HASH_SECRET: 'ip-secret',
  SUPABASE_URL: 'https://db.test',
  SUPABASE_SERVICE_ROLE_KEY: 'service-key'
};

let handler: Handler;
let visitor: VisitorModule;
let calls: { url: string; init: RequestInit }[];
let rpcStatus: number;

const deno = {
  serve: (served: Handler) => {
    handler = served;
  },
  env: { get: (name: string) => ENV[name] }
};

before(async () => {
  stubGlobal('Deno', deno);
  await import(HANDLER_MODULE);
  visitor = (await import(VISITOR_MODULE)) as VisitorModule;
});

beforeEach(() => {
  calls = [];
  rpcStatus = 204;
  stubGlobal('Deno', deno);
  stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(null, { status: rpcStatus });
  });
});

afterEach(() => {
  mock.restoreAll();
  restoreStubs();
});

function visit(headers: Record<string, string> = {}, method = 'POST') {
  return handler(
    new Request('https://db.test/functions/v1/record-visit', {
      method,
      headers: {
        origin: 'https://chessvision.org',
        'user-agent': BROWSER,
        'x-proxy-secret': 'proxy-secret',
        'x-real-client-ip': '203.0.113.7',
        ...headers
      }
    })
  );
}

const sentHash = (index: number) =>
  (JSON.parse(String(calls[index]?.init.body)) as { p_network_hash: string })
    .p_network_hash;

describe('record-visit', () => {
  test('a browser visit sends only a keyed hash to the database', async () => {
    assert.equal((await visit()).status, 204);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.url, 'https://db.test/rest/v1/rpc/record_visit');
    assert.deepEqual(JSON.parse(String(calls[0]?.init.body)), {
      p_network_hash: createHmac('sha256', 'ip-secret')
        .update('visit:203.0.113.7')
        .digest('hex')
    });
  });

  test('two addresses of one IPv6 network are one visitor', async () => {
    await visit({ 'x-real-client-ip': '2001:db8:1:2:aaaa::1' });
    await visit({ 'x-real-client-ip': '2001:db8:1:2:bbbb:0:0:9' });
    await visit({ 'x-real-client-ip': '2001:db8:1:3:aaaa::1' });
    assert.equal(sentHash(0), sentHash(1));
    assert.notEqual(sentHash(0), sentHash(2));
  });

  const refused: [string, Record<string, string>, string, number][] = [
    ['a GET request', {}, 'GET', 405],
    ['a wrong proxy secret', { 'x-proxy-secret': 'guess' }, 'POST', 403],
    ['another site', { origin: 'https://evil.test' }, 'POST', 403],
    ['a missing client address', { 'x-real-client-ip': '' }, 'POST', 400],
    ['a crawler', { 'user-agent': 'Googlebot/2.1' }, 'POST', 204]
  ];
  for (const [name, headers, method, status] of refused)
    test(`${name} is answered with ${status} and not counted`, async () => {
      assert.equal((await visit(headers, method)).status, status);
      assert.equal(calls.length, 0);
    });

  test('a database failure is reported without the visitor hash', async () => {
    const log = mock.method(console, 'error', () => {});
    rpcStatus = 500;
    assert.equal((await visit()).status, 502);
    assert.deepEqual(log.mock.calls[0]?.arguments, [
      'Visit was not recorded:',
      500
    ]);
  });

  test('an unreachable database gives 502', async () => {
    mock.method(console, 'error', () => {});
    stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    assert.equal((await visit()).status, 502);
  });
});

describe('visitorNetwork', () => {
  const cases: [string, string | null][] = [
    ['203.0.113.7', '203.0.113.7'],
    ['2001:DB8::1', '2001:db8:0:0'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['::1', '0:0:0:0'],
    ['', null],
    ['unknown', null],
    ['2001:zz::1', null]
  ];
  for (const [ip, network] of cases)
    test(`"${ip}" gives ${network}`, () => {
      assert.equal(visitor.visitorNetwork(ip), network);
    });
});

describe('isAutomated', () => {
  test('a normal browser is a person', () => {
    assert.equal(visitor.isAutomated(BROWSER), false);
  });

  for (const agent of [null, '', 'HeadlessChrome/158', 'curl/8.9', 'bingbot/2'])
    test(`${JSON.stringify(agent)} is automated`, () => {
      assert.equal(visitor.isAutomated(agent), true);
    });
});
