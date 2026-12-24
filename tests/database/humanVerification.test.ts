import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { verifyHuman } from '@/lib/platform/humanVerification';
import {
  buildManualDatabaseUrl,
  buildPdbUrl,
  buildYacpdbUrl,
  searchPositionDatabases
} from '@/modules/editor/database/databaseSearch';

import {
  FEN_A,
  FUNCTIONS,
  hit,
  json,
  stubFetch,
  type TurnstileOptions
} from '@tests/support/appDataFixtures';
import {
  captureConsole,
  deferred,
  nextTask,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';

describe('manual database links', () => {
  test('PDB links encode every piece with its German letter and square', () => {
    assert.equal(
      buildPdbUrl(FEN_A),
      "https://pdb.dieschwalbe.de/search.jsp?expression=POSITION%3D'sKd5%20wKe3%20wDd2'"
    );
  });

  test('PDB links count the files of neighbouring pieces', () => {
    assert.match(
      decodeURIComponent(buildPdbUrl('KQ1k4/8/8/8/8/8/8/8')),
      /'wKa8 wDb8 sKd8'$/
    );
  });

  test('PDB links mark pieces without a PDB letter with a question mark', () => {
    assert.equal(
      buildPdbUrl('8/8/8/3k4/8/4K3/3C4/8 w - - 0 1'),
      "https://pdb.dieschwalbe.de/search.jsp?expression=POSITION%3D'sKd5%20wKe3%20w%3Fd2'"
    );
  });

  test('PDB links of an empty board carry an empty expression', () => {
    assert.equal(
      buildPdbUrl('8/8/8/8/8/8/8/8'),
      "https://pdb.dieschwalbe.de/search.jsp?expression=POSITION%3D''"
    );
  });

  test('YACPDB links embed the escaped board in URL-safe base64', () => {
    assert.equal(
      buildYacpdbUrl(FEN_A),
      'https://www.yacpdb.org/#search/OFwvOFwvOFwvM2s0XC84XC80SzNcLzNRNFwvOC8vLy8vLy8vLy8vLy8vMS8xLzEvMA==/1'
    );
  });

  test('YACPDB links encode non-ASCII text as UTF-8 and replace slashes with stars', () => {
    assert.equal(
      buildYacpdbUrl('8\u00FF'),
      'https://www.yacpdb.org/#search/OMO*Ly8vLy8vLy8vLy8vLy8xLzEvMS8w/1'
    );
  });

  test('the provider switch picks the matching builder', () => {
    assert.equal(buildManualDatabaseUrl('pdb', FEN_A), buildPdbUrl(FEN_A));
    assert.equal(
      buildManualDatabaseUrl('yacpdb', FEN_A),
      buildYacpdbUrl(FEN_A)
    );
  });
});

describe('human verification and protected database search', () => {
  const widget = { options: null as TurnstileOptions | null };
  const SEARCH_OK = {
    lichess: hit(true, 'https://lichess.org/analysis/found'),
    chessdb: hit(false, 'https://www.chessdb.cn/found')
  };

  function turnstile(onExecute: () => void = () => {}) {
    const renders: unknown[] = [];
    const resets: string[] = [];
    const executes: string[] = [];
    const containers = new Map<string, { id: string; style: object }>();
    stubGlobal(
      'document',
      Object.assign(new EventTarget(), {
        head: { appendChild: () => {} },
        body: {
          appendChild: (element: { id: string; style: object }) => {
            containers.set(element.id, element);
          }
        },
        getElementById: (id: string) => containers.get(id) ?? null,
        createElement: () => ({ id: '', style: {} })
      })
    );
    stubProperty(globalThis.window, 'turnstile', {
      render: (_container: unknown, options: TurnstileOptions) => {
        widget.options = options;
        renders.push(options.sitekey);
        return 'widget-1';
      },
      reset: (id: string) => resets.push(id),
      execute: (id: string) => {
        executes.push(id);
        onExecute();
      }
    });
    return { renders, resets, executes, containers };
  }

  const withSiteKey = () =>
    stubProperty(
      Reflect.get(globalThis, '__VITE_TEST_ENV__') as object,
      'VITE_TURNSTILE_SITE_KEY',
      'site-key'
    );

  const token = () => widget.options?.callback('human-token');

  test('without a configured site key verification fails and a protected search reports it', async (t) => {
    captureConsole(t, 'error');
    const { renders, executes } = turnstile();
    const calls = stubFetch(() =>
      json({ message: 'verification_required' }, 403)
    );
    await assert.rejects(searchPositionDatabases(FEN_A), {
      message: 'verification_required'
    });
    assert.deepEqual(
      calls.map(({ url }) => url),
      [`${FUNCTIONS}/chess-database-search`]
    );
    assert.deepEqual(renders, []);
    assert.deepEqual(executes, []);
  });

  test('a token that never arrives expires after exactly 60 seconds', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    withSiteKey();
    const { renders, resets, executes, containers } = turnstile();
    const calls = stubFetch(() => json({ verified: true }));
    let result: boolean | null = null;
    const pending = verifyHuman().then((value) => {
      result = value;
    });
    await nextTask();
    assert.deepEqual(renders, ['site-key']);
    assert.deepEqual(resets, ['widget-1']);
    assert.deepEqual(executes, ['widget-1']);
    assert.equal(widget.options?.execution, 'execute');
    assert.equal(widget.options?.appearance, 'interaction-only');
    assert.deepEqual([...containers.keys()], ['cv-turnstile-container']);
    t.mock.timers.tick(59_999);
    await nextTask();
    assert.equal(result, null);
    t.mock.timers.tick(1);
    await pending;
    assert.equal(result, false);
    assert.deepEqual(calls, []);
  });

  test('the widget error and expiry callbacks fail the verification without calling the server', async () => {
    withSiteKey();
    for (const event of ['error-callback', 'expired-callback'] as const) {
      const { renders, resets } = turnstile(() => widget.options?.[event]());
      const calls = stubFetch(() => json({ verified: true }));
      assert.equal(await verifyHuman(), false, event);
      assert.deepEqual(renders, [], event);
      assert.deepEqual(resets, ['widget-1'], event);
      assert.deepEqual(calls, [], event);
      mock.restoreAll();
    }
  });

  test('a token the server does not confirm with exactly true fails, and a retry is allowed', async (t) => {
    withSiteKey();
    const log = captureConsole(t, 'error');
    for (const response of [
      () => json({ verified: false }),
      () => json({ verified: 'true' }),
      () => json({}),
      () => json({ message: 'invalid_token' }, 400),
      () => json({ message: 'boom' }, 500),
      () => Promise.reject(new Error('offline'))
    ]) {
      turnstile(token);
      const calls = stubFetch(response);
      assert.equal(await verifyHuman(), false);
      assert.deepEqual(calls, [
        { url: `${FUNCTIONS}/verify-human`, body: { token: 'human-token' } }
      ]);
      mock.restoreAll();
    }
    assert.equal(log().length, 2);
  });

  test('a protected search that stays unverified rejects without a second search request', async (t) => {
    captureConsole(t, 'error');
    withSiteKey();
    turnstile(() => widget.options?.['error-callback']());
    const calls = stubFetch(() =>
      json({ message: 'verification_required' }, 403)
    );
    await assert.rejects(searchPositionDatabases(FEN_A), {
      message: 'verification_required'
    });
    assert.equal(calls.length, 1);
  });

  test('concurrent verifications share one challenge and the result is remembered', async () => {
    withSiteKey();
    const { resets, executes } = turnstile(token);
    const calls = stubFetch(() => json({ verified: true }));
    const [first, second] = await Promise.all([verifyHuman(), verifyHuman()]);
    assert.deepEqual([first, second], [true, true]);
    assert.deepEqual(resets, ['widget-1']);
    assert.deepEqual(executes, ['widget-1']);
    assert.equal(calls.length, 1);
    assert.equal(await verifyHuman(), true);
    assert.equal(calls.length, 1);
    assert.deepEqual(executes, ['widget-1']);
  });

  test('a verified session retries the search once after verification_required', async () => {
    let attempts = 0;
    const calls = stubFetch(() =>
      ++attempts === 1
        ? json({ message: 'verification_required' }, 403)
        : json(SEARCH_OK)
    );
    const result = await searchPositionDatabases(FEN_A);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], calls[1]);
    assert.match(String(calls[0]?.body['sessionId']), /^[0-9a-f-]{36}$/);
    assert.deepEqual(result, {
      lichess: { found: true, url: 'https://lichess.org/analysis/found' },
      chessdb: { found: false, url: 'https://www.chessdb.cn/found' }
    });
  });

  test('a 403 with a different message is not retried', async () => {
    const calls = stubFetch(() => json({ message: 'forbidden' }, 403));
    await assert.rejects(searchPositionDatabases(FEN_A), {
      message: 'forbidden'
    });
    assert.equal(calls.length, 1);
  });

  test('empty and invalid positions never reach the network and return link-only results', async () => {
    const calls = stubFetch(() => json(SEARCH_OK));
    assert.deepEqual(await searchPositionDatabases(''), {
      lichess: { found: false, url: 'https://lichess.org/analysis/standard/' },
      chessdb: { found: false, url: 'https://www.chessdb.cn/queryc_en/?' }
    });
    assert.deepEqual(await searchPositionDatabases('x y'), {
      lichess: {
        found: false,
        url: 'https://lichess.org/analysis/standard/x_y'
      },
      chessdb: { found: false, url: 'https://www.chessdb.cn/queryc_en/?x_y' }
    });
    assert.deepEqual(calls, []);
  });

  test('only https result links are trusted; others fall back to the computed link and not-found', async () => {
    stubFetch(() =>
      json({
        lichess: hit(true, 'javascript:alert(1)'),
        chessdb: hit(true, 'https://www.chessdb.cn/ok')
      })
    );
    assert.deepEqual(await searchPositionDatabases(FEN_A), {
      lichess: {
        found: false,
        url: 'https://lichess.org/analysis/standard/8/8/8/3k4/8/4K3/3Q4/8_w_-_-_0_1'
      },
      chessdb: { found: true, url: 'https://www.chessdb.cn/ok' }
    });
  });

  test('malformed responses are rejected', async (t) => {
    const log = captureConsole(t, 'error');
    const bad: [unknown, number, string][] = [
      [{ lichess: hit(true, 'https://x.test') }, 200, 'invalid_response'],
      [
        {
          lichess: { found: 'yes', url: 'https://x.test' },
          chessdb: hit(true, 'https://x.test')
        },
        200,
        'invalid_response'
      ],
      [
        {
          lichess: hit(true, 'https://x.test'),
          chessdb: { found: true, url: 5 }
        },
        200,
        'invalid_response'
      ],
      [{ lichess: null, chessdb: null }, 200, 'invalid_response'],
      [[], 200, 'invalid_response'],
      [{ message: 'upstream down' }, 502, 'upstream down'],
      [{}, 404, 'request_failed']
    ];
    for (const [body, status, message] of bad) {
      stubFetch(() => json(body, status));
      await assert.rejects(
        searchPositionDatabases(FEN_A),
        { message },
        JSON.stringify(body)
      );
      mock.restoreAll();
    }
    assert.equal(log().length, 1);
  });

  test('an already aborted signal stops before any request', async () => {
    const calls = stubFetch(() => json(SEARCH_OK));
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(searchPositionDatabases(FEN_A, controller.signal), {
      name: 'AbortError'
    });
    assert.deepEqual(calls, []);
  });

  test('aborting while the request is in flight discards the response', async () => {
    const gate = deferred<Response>();
    stubFetch(() => gate.promise);
    const controller = new AbortController();
    const search = searchPositionDatabases(FEN_A, controller.signal);
    controller.abort();
    gate.resolve(json(SEARCH_OK));
    await assert.rejects(search, { name: 'AbortError' });
  });
});
