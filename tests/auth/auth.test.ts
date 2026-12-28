import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import { invokeProtected } from '@/lib/platform/protectedFunctions';
import { AuthClient } from '@/modules/auth/core/AuthClient';
import {
  decodeUnverifiedJwtPayload,
  toAuthError
} from '@/modules/auth/core/authUtils';
import { FetchClient } from '@/modules/auth/core/FetchClient';
import { supabase } from '@/modules/auth/core/Supabase';
import { type Session } from '@/modules/auth/core/types';
import {
  DEFAULT_PROFILE,
  GUEST_PROFILE_KEY,
  profileService,
  readGuestProfile,
  writeGuestProfile
} from '@/modules/auth/profile/profile';
import { dataMigration } from '@/modules/auth/storage/dataMigration';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import {
  deferred,
  memoryStorage,
  nextTask,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

afterEach(() => {
  mock.restoreAll();
  restoreStubs();
});

const token = (exp: number) =>
  `header.${btoa(JSON.stringify({ exp }))}.signature`;

describe('token refresh', () => {
  function setup() {
    const doc = stubGlobal(
      'document',
      Object.assign(new EventTarget(), { visibilityState: 'visible' })
    );
    stubGlobal('window', new EventTarget());
    stubGlobal('localStorage', memoryStorage());
    const client = new FetchClient('https://auth.test', 'test-key');
    const auth = new AuthClient(client);
    const expired = {
      access_token: token(1),
      refresh_token: 'expired-refresh',
      token_type: 'bearer',
      expires_in: 0,
      user: { id: 'test-user' }
    } as Session;
    client.setSession(expired);
    const { promise: response, resolve } = deferred<Response>();
    const fetchMock = mock.method(globalThis, 'fetch', async (url: string) =>
      url.includes('refresh_token')
        ? response
        : new Response(null, { status: 204 })
    );
    const complete = () =>
      resolve(
        new Response(
          JSON.stringify({
            ...expired,
            access_token: token(Math.floor(Date.now() / 1000) + 3600),
            refresh_token: 'new-refresh'
          }),
          { status: 200 }
        )
      );
    return { doc, client, auth, fetchMock, complete };
  }

  test('parallel refresh triggers perform one token request', async () => {
    const state = setup();
    const refreshed = deferred<void>();
    state.auth.onAuthStateChange((event) => {
      if (event === 'TOKEN_REFRESHED') refreshed.resolve();
    });
    state.doc.dispatchEvent(new Event('visibilitychange'));
    state.doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(state.fetchMock.mock.callCount(), 1);
    state.complete();
    await refreshed.promise;
    assert.equal(state.client.getSession()?.refresh_token, 'new-refresh');
    await state.auth.signOut();
  });

  test('a late refresh response cannot restore a signed-out session', async () => {
    const state = setup();
    state.doc.dispatchEvent(new Event('visibilitychange'));
    await state.auth.signOut();
    state.complete();
    await nextTask();
    assert.equal(state.client.getSession(), null);
  });
});

describe('unverified JWT payload', () => {
  const jwt = (payload: unknown) =>
    `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;

  test('base64url payloads with URL-safe characters and UTF-8 decode', () => {
    const payload = {
      exp: 1893456000,
      aal: 'aal2',
      sub: 'a7c9e2f4-1b3d-4e5f-9a8b-7c6d5e4f3a2b',
      email: 'şahmat>>?@test.dev',
      amr: [{ method: 'totp', timestamp: 1700000000 }]
    };
    const token = jwt(payload);
    assert.match(token.split('.')[1] ?? '', /[-_]/);
    assert.deepEqual(decodeUnverifiedJwtPayload(token), payload);
  });

  test('malformed or mistyped payloads are rejected', () => {
    assert.equal(decodeUnverifiedJwtPayload(undefined), null);
    assert.equal(decodeUnverifiedJwtPayload('no-dots'), null);
    assert.equal(decodeUnverifiedJwtPayload('a.%%%.c'), null);
    assert.equal(decodeUnverifiedJwtPayload(jwt('text')), null);
    assert.equal(decodeUnverifiedJwtPayload(jwt([1])), null);
    assert.equal(decodeUnverifiedJwtPayload(jwt({ exp: '1' })), null);
    assert.equal(decodeUnverifiedJwtPayload(jwt({ aal: 'aal9' })), null);
    assert.equal(
      decodeUnverifiedJwtPayload(
        `h.${Buffer.from([0xff, 0xfe]).toString('base64url')}.s`
      ),
      null
    );
  });

  test('auth errors map 401 and 403 to API errors and keep the status', () => {
    const error = (status?: number) => ({
      message: `failed ${status ?? 'without status'}`,
      details: '',
      hint: '',
      code: 'PGRST',
      ...(status === undefined ? {} : { status })
    });
    assert.equal(toAuthError(null), null);
    for (const status of [401, 403])
      assert.deepStrictEqual(toAuthError(error(status)), {
        name: 'AuthApiError',
        message: `failed ${status}`,
        status
      });
    assert.deepStrictEqual(toAuthError(error(500)), {
      name: 'AuthUnknownError',
      message: 'failed 500',
      status: 500
    });
    assert.deepStrictEqual(toAuthError(error()), {
      name: 'AuthUnknownError',
      message: 'failed without status'
    });
  });
});

describe('protected edge functions', () => {
  const respond = (body: string, status: number) =>
    mock.method(
      globalThis,
      'fetch',
      async () => new Response(body, { status })
    );

  test('a non-JSON gateway error keeps its HTTP status', async () => {
    const log = mock.method(console, 'error', () => {});
    respond('<html>502 Bad Gateway</html>', 502);
    const result = await invokeProtected('verify-human', {});
    assert.deepEqual(result, {
      data: null,
      error: { status: 502, message: 'request_failed' }
    });
    assert.equal(log.mock.callCount(), 1);
  });

  test('server error messages are passed through for client handling', async () => {
    respond('{"message":"verification_required"}', 403);
    const result = await invokeProtected('chess-database-search', {});
    assert.deepEqual(result.error, {
      status: 403,
      message: 'verification_required'
    });
  });

  test('a successful response without a JSON object is an invalid response', async () => {
    for (const body of ['', '[1,2]', 'ok']) {
      respond(body, 200);
      const result = await invokeProtected('verify-human', {});
      assert.deepEqual(result, {
        data: null,
        error: { status: 200, message: 'invalid_response' }
      });
      mock.restoreAll();
    }
  });

  test('a JSON object response is returned as data', async () => {
    respond('{"verified":true}', 200);
    assert.deepEqual(await invokeProtected('verify-human', {}), {
      data: { verified: true },
      error: null
    });
  });

  test('a network failure is reported without throwing', async () => {
    const log = mock.method(console, 'error', () => {});
    mock.method(globalThis, 'fetch', async () => {
      throw new TypeError('offline');
    });
    assert.deepEqual(await invokeProtected('verify-human', {}), {
      data: null,
      error: { message: 'offline' }
    });
    assert.equal(log.mock.callCount(), 1);
  });
});

describe('guest profile', () => {
  const values = new Map<string, string>();

  beforeEach(() => {
    values.clear();
    stubGlobal('localStorage', memoryStorage(values));
  });

  const storeLegacyProfile = (displayName: string) =>
    values.set(
      GUEST_PROFILE_KEY,
      JSON.stringify({
        displayName,
        supporterUntil: '2099-01-01T00:00:00.000Z',
        supporterMonthlyUsd: 500
      })
    );

  const mockProfileService = (cloudName: string) => ({
    get: mock.method(profileService, 'get', async () => ({
      ...DEFAULT_PROFILE,
      displayName: cloudName
    })),
    update: mock.method(profileService, 'updateDisplayName', async () => {})
  });

  test('storage retains the display name and drops donation status', () => {
    storeLegacyProfile('A. Composer');
    const profile = readGuestProfile();
    assert.deepEqual(profile, { displayName: 'A. Composer' });
    writeGuestProfile(profile);
    assert.deepEqual(JSON.parse(values.get(GUEST_PROFILE_KEY)!), profile);
  });

  test('a former supporter status alone migrates nothing to the cloud', async () => {
    storeLegacyProfile(DEFAULT_PROFILE.displayName);
    const service = mockProfileService(DEFAULT_PROFILE.displayName);
    await dataMigration.migrateToCloud('former-supporter');
    assert.equal(service.get.mock.callCount(), 0);
    assert.equal(service.update.mock.callCount(), 0);
  });

  test('a custom display name migrates exactly once to a new cloud profile', async () => {
    storeLegacyProfile('A. Composer');
    const service = mockProfileService(DEFAULT_PROFILE.displayName);
    await dataMigration.migrateToCloud('new-user');
    await dataMigration.migrateToCloud('new-user');
    assert.deepEqual(
      service.update.mock.calls.map((call) => call.arguments),
      [['new-user', 'A. Composer']]
    );
  });

  test('a local display name never replaces an existing cloud display name', async () => {
    storeLegacyProfile('Local Composer');
    const service = mockProfileService('Cloud Composer');
    await dataMigration.migrateToCloud('existing-user');
    assert.equal(service.update.mock.callCount(), 0);
  });
});

describe('sync storage requests', () => {
  test('concurrent reads share a request only within one user and completed reads fetch again', async (t) => {
    let userId = 'alice';
    t.mock.method(supabase.auth, 'getVerifiedSession', (): Session => ({
      access_token: 'test-access-token',
      refresh_token: 'test-refresh-token',
      token_type: 'bearer',
      expires_in: 3600,
      user: {
        id: userId,
        created_at: '2026-01-01T00:00:00Z',
        app_metadata: {},
        user_metadata: {}
      }
    }));
    const exchanges: {
      url: string;
      method: string | undefined;
      response: ReturnType<typeof deferred<Response>>;
    }[] = [];
    t.mock.method(globalThis, 'fetch', (url: string, init: RequestInit) => {
      const response = deferred<Response>();
      exchanges.push({ url, method: init.method, response });
      return response.promise;
    });
    t.after(() => {
      for (const { response } of exchanges)
        response.resolve(new Response(null, { status: 204 }));
    });
    const requests = () =>
      exchanges.map(({ url, method }) => {
        const { pathname, searchParams } = new URL(url);
        return {
          method,
          pathname,
          user: searchParams.getAll('user_id'),
          key: searchParams.getAll('key')
        };
      });
    const themeRequest = (user: string) => ({
      method: 'GET',
      pathname: '/rest/v1/user_data',
      user: [`eq.${user}`],
      key: ['eq.theme']
    });

    const first = syncStorage.get('theme');
    const duplicate = syncStorage.get('theme');
    await nextTask();
    assert.deepEqual(
      requests(),
      [themeRequest('alice')],
      'overlapping reads for Alice must send exactly one theme request'
    );

    userId = 'bob';
    const otherUser = syncStorage.get('theme');
    await nextTask();
    assert.deepEqual(
      requests(),
      [themeRequest('alice'), themeRequest('bob')],
      'Bob must send his own request while Alice’s request is pending'
    );

    exchanges[0]!.response.resolve(Response.json([{ value: 'alice-theme' }]));
    exchanges[1]!.response.resolve(Response.json([{ value: 'bob-theme' }]));
    assert.deepEqual(await first, { value: 'alice-theme' });
    assert.deepEqual(await duplicate, { value: 'alice-theme' });
    assert.deepEqual(await otherUser, { value: 'bob-theme' });

    const fresh = syncStorage.get('theme');
    await nextTask();
    assert.deepEqual(
      requests(),
      [themeRequest('alice'), themeRequest('bob'), themeRequest('bob')],
      'a completed read must not prevent a later request for Bob’s theme'
    );
    exchanges[2]!.response.resolve(Response.json([{ value: 'updated-theme' }]));
    assert.deepEqual(await fresh, { value: 'updated-theme' });
  });
});
