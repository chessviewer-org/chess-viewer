import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

interface ProxyEnv {
  SUPABASE_FUNCTIONS_ORIGIN: string;
  PROXY_SHARED_SECRET: string;
}

const PROXY_MODULE = '../cloudflare/db-search-proxy.js';
const { default: proxy } = (await import(PROXY_MODULE)) as {
  default: { fetch: (request: Request, env: ProxyEnv) => Promise<Response> };
};

const ENV = {
  SUPABASE_FUNCTIONS_ORIGIN: 'https://abc.supabase.co',
  PROXY_SHARED_SECRET: 's3cret'
};

interface Captured {
  url: string;
  init: RequestInit & { duplex?: string };
}

const realFetch = globalThis.fetch;

function stubFetch(): Captured[] {
  const calls: Captured[] = [];
  globalThis.fetch = (async (url: string, init: Captured['init']) => {
    calls.push({ url, init });
    return new Response('ok');
  }) as unknown as typeof fetch;
  return calls;
}

describe('db search proxy', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test('forwards a legitimate GET to the configured origin with trusted headers', async () => {
    const calls = stubFetch();
    await proxy.fetch(
      new Request(
        'https://proxy.test/functions/v1/chess-database-search?fen=x',
        {
          headers: {
            'CF-Connecting-IP': '203.0.113.7',
            'x-forwarded-for': '1.2.3.4'
          }
        }
      ),
      ENV
    );
    assert.equal(calls.length, 1);
    const [call] = calls;
    assert.equal(
      call?.url,
      'https://abc.supabase.co/functions/v1/chess-database-search?fen=x'
    );
    assert.equal(call?.init.method, 'GET');
    const headers = call?.init.headers as Headers;
    assert.equal(headers.get('x-proxy-secret'), 's3cret');
    assert.equal(headers.get('x-real-client-ip'), '203.0.113.7');
    assert.equal(headers.has('x-forwarded-for'), false);
  });

  test('keeps a protocol-relative path on the configured origin', async () => {
    const calls = stubFetch();
    await proxy.fetch(
      new Request('https://proxy.test//evil.test/steal?a=1'),
      ENV
    );
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.url, 'https://abc.supabase.co//evil.test/steal?a=1');
  });

  test('forwards a POST body with duplex half', async () => {
    const calls = stubFetch();
    await proxy.fetch(
      new Request('https://proxy.test/functions/v1/chess-database-search', {
        method: 'POST',
        body: '{"fen":"x"}'
      }),
      ENV
    );
    assert.equal(calls.length, 1);
    const [call] = calls;
    assert.equal(call?.init.method, 'POST');
    assert.equal(call?.init.duplex, 'half');
    assert.equal(
      await new Response(call?.init.body as ReadableStream).text(),
      '{"fen":"x"}'
    );
  });
});
