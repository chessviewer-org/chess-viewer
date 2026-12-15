import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';

import { notFound, pageFor } from '@/app/routes/pages';
import { isMfaPending, verifiedSession } from '@/auth/core/authUtils';
import { AuthClient, FetchClient, type Session } from '@/auth/core/Supabase';
import { getRouteSeo } from '@/shared/constants/seoRoutes';

import {
  deferred,
  memoryStorage,
  nextTask,
  restoreStubs,
  stubGlobal
} from './support/globals';

interface Factor {
  id: string;
  created_at: string;
  updated_at: string;
  status: 'verified' | 'unverified';
  factor_type: string;
}

interface RecoveryFragment {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

interface FragmentModule {
  parseRecoveryFragment: (hash: string) => RecoveryFragment | null;
}

interface RoutesModule {
  PRERENDERED_ROUTES: string[];
}

interface IpGateModule {
  constantTimeEqual: (a: string, b: string) => boolean;
}

interface RecoveryAuth {
  establishRecoverySession: (
    session: RecoveryFragment
  ) => Promise<{ error: { name: string; status?: number } | null }>;
  confirmPassword: (credentials: {
    email: string;
    password: string;
  }) => Promise<{
    data: { user: { id: string } | null; session: Session | null };
    error: { message: string } | null;
  }>;
  getVerifiedSession: () => Session | null;
  mfa: { completeRecovery: () => void };
}

const FRAGMENT_MODULE = '@/pages/AuthPages/utils/authUtils';
const ROUTES_MODULE = '../scripts/prerendered-routes.mjs';
const IP_GATE_MODULE = '../supabase/functions/_shared/ipGate.ts';
const STORAGE_KEY = 'sb-chess-vision-auth-token';

const jwt = (payload: object) =>
  `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;

const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;

function factor(status: Factor['status']): Factor {
  return {
    id: `factor-${status}`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    status,
    factor_type: 'totp'
  };
}

interface SessionOptions {
  aal?: 'aal1' | 'aal2';
  factors?: Factor[];
  recovery?: boolean;
  tag?: string;
  exp?: number;
}

function makeSession(userId: string, options: SessionOptions = {}): Session {
  const {
    aal = 'aal1',
    factors = [],
    recovery = false,
    tag = 'one',
    exp = inOneHour()
  } = options;
  const base = {
    access_token: jwt({ exp, aal, tag }),
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: `refresh-${userId}-${tag}`,
    user: {
      id: userId,
      created_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
      factors
    }
  };
  return (recovery ? { ...base, mfa_recovery: true } : base) as Session;
}

type Call = [string, Session | null];

interface Fixture {
  auth: AuthClient;
  client: FetchClient;
  window: EventTarget;
  storage: Storage;
  calls: Call[];
  initialCalls: Call[];
  requests: Array<{
    url: string;
    method: string | undefined;
    headers: Record<string, string>;
    body: string | null;
  }>;
  respond: (handler: (url: string) => Response | Promise<Response>) => void;
}

let active: AuthClient | null = null;

function fixture(initial: Session | null, stored?: string): Fixture {
  stubGlobal(
    'document',
    Object.assign(new EventTarget(), { visibilityState: 'visible' })
  );
  const window = stubGlobal('window', new EventTarget());
  const storage = stubGlobal('localStorage', memoryStorage());
  if (stored !== undefined) storage.setItem(STORAGE_KEY, stored);
  const client = new FetchClient('https://auth.test', 'test-key');
  const requests: Fixture['requests'] = [];
  let handler: (url: string) => Response | Promise<Response> = () =>
    new Response(null, { status: 204 });
  mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    requests.push({
      url,
      method: init.method,
      headers: init.headers as Record<string, string>,
      body: typeof init.body === 'string' ? init.body : null
    });
    return handler(url);
  });
  const auth = new AuthClient(client);
  active = auth;
  if (initial) client.setSession(initial);
  const calls: Call[] = [];
  auth.onAuthStateChange((event, session) => {
    calls.push([event, session]);
  });
  const initialCalls = [...calls];
  calls.length = 0;
  return {
    auth,
    client,
    window,
    storage,
    calls,
    initialCalls,
    requests,
    respond: (next) => {
      handler = next;
    }
  };
}

function emitStorage(
  target: EventTarget,
  key: string | null,
  newValue: string | null
): void {
  target.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }));
}

const asRecovery = (auth: AuthClient) => auth as unknown as RecoveryAuth;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

afterEach(async () => {
  await active?.signOut();
  active = null;
  mock.restoreAll();
  restoreStubs();
});

describe('MFA pending sessions', () => {
  const rows: Array<{
    name: string;
    session: () => Session | null;
    pending: boolean;
  }> = [
    {
      name: 'aal1 without factors is not pending',
      session: () => makeSession('u1'),
      pending: false
    },
    {
      name: 'aal1 with only an unverified factor is not pending',
      session: () => makeSession('u1', { factors: [factor('unverified')] }),
      pending: false
    },
    {
      name: 'aal1 with a verified factor is pending',
      session: () => makeSession('u1', { factors: [factor('verified')] }),
      pending: true
    },
    {
      name: 'aal2 with a verified factor is not pending',
      session: () =>
        makeSession('u1', { aal: 'aal2', factors: [factor('verified')] }),
      pending: false
    },
    {
      name: 'aal1 with a verified factor and an MFA recovery mark is not pending',
      session: () =>
        makeSession('u1', { factors: [factor('verified')], recovery: true }),
      pending: false
    },
    {
      name: 'a missing session is not pending',
      session: () => null,
      pending: false
    }
  ];

  for (const row of rows)
    test(`isMfaPending: ${row.name}`, () => {
      assert.equal(isMfaPending(row.session()), row.pending);
    });

  test('verifiedSession hides a pending session', () => {
    const pending = makeSession('u1', { factors: [factor('verified')] });
    assert.equal(verifiedSession(pending), null);
  });

  test('verifiedSession returns the very same verified session', () => {
    const verified = makeSession('u1', {
      aal: 'aal2',
      factors: [factor('verified')]
    });
    assert.equal(verifiedSession(verified), verified);
  });

  test('verifiedSession returns a session without factors', () => {
    const plain = makeSession('u1');
    assert.equal(verifiedSession(plain), plain);
  });

  test('verifiedSession of nothing is null', () => {
    assert.equal(verifiedSession(null), null);
  });

  test('the client exposes no verified session while MFA is pending', () => {
    const state = fixture(makeSession('u1', { factors: [factor('verified')] }));
    assert.equal(asRecovery(state.auth).getVerifiedSession(), null);
  });

  test('the client exposes the session once MFA is satisfied', () => {
    const verified = makeSession('u1', {
      aal: 'aal2',
      factors: [factor('verified')]
    });
    const state = fixture(verified);
    assert.equal(asRecovery(state.auth).getVerifiedSession(), verified);
  });
});

describe('password confirmation', () => {
  const current = () => makeSession('current', { tag: 'current' });
  const other = makeSession('other', { tag: 'other' });
  const credentials = { email: 'a@b.test', password: 'correct horse' };

  function granted() {
    const state = fixture(current());
    state.respond(() =>
      json({
        access_token: other.access_token,
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: other.refresh_token,
        user: other.user
      })
    );
    return state;
  }

  test('posts the credentials to the password grant', async () => {
    const state = granted();
    await asRecovery(state.auth).confirmPassword(credentials);
    assert.equal(state.requests.length, 1);
    assert.equal(
      state.requests[0]?.url,
      'https://auth.test/auth/v1/token?grant_type=password'
    );
    assert.equal(state.requests[0]?.method, 'POST');
    assert.deepEqual(
      JSON.parse(state.requests[0]?.body ?? 'null'),
      credentials
    );
  });

  test('returns the confirmed user and session', async () => {
    const state = granted();
    const { data, error } = await asRecovery(state.auth).confirmPassword(
      credentials
    );
    assert.equal(error, null);
    assert.equal(data.user?.id, 'other');
    assert.equal(data.session?.access_token, other.access_token);
  });

  test('keeps the current session untouched', async () => {
    const state = granted();
    const before = state.client.getSession();
    await asRecovery(state.auth).confirmPassword(credentials);
    assert.equal(state.client.getSession(), before);
    assert.equal(state.client.getSession()?.user.id, 'current');
  });

  test('notifies no listener', async () => {
    const state = granted();
    await asRecovery(state.auth).confirmPassword(credentials);
    assert.deepEqual(state.calls, []);
  });

  test('does not persist the confirmed session', async () => {
    const state = granted();
    await asRecovery(state.auth).confirmPassword(credentials);
    assert.equal(state.storage.getItem(STORAGE_KEY), null);
  });

  test('a wrong password returns an error and no session', async () => {
    const state = fixture(current());
    state.respond(() => json({ message: 'Invalid login credentials' }, 400));
    const { data, error } = await asRecovery(state.auth).confirmPassword({
      email: 'a@b.test',
      password: 'wrong'
    });
    assert.equal(error?.message, 'Invalid login credentials');
    assert.equal(data.session, null);
    assert.equal(data.user, null);
  });

  test('a wrong password leaves the session and listeners untouched', async () => {
    const state = fixture(current());
    const before = state.client.getSession();
    state.respond(() => json({ message: 'Invalid login credentials' }, 400));
    await asRecovery(state.auth).confirmPassword({
      email: 'a@b.test',
      password: 'wrong'
    });
    assert.equal(state.client.getSession(), before);
    assert.deepEqual(state.calls, []);
  });
});

describe('recovery session', () => {
  const recovery: RecoveryFragment = {
    access_token: jwt({ exp: inOneHour(), aal: 'aal1', purpose: 'recovery' }),
    refresh_token: 'recovery-refresh',
    expires_in: 3600,
    token_type: 'bearer'
  };
  const recoveredUser = makeSession('recovering').user;

  test('validates the token against the user endpoint with its own Bearer header', async () => {
    const state = fixture(makeSession('current', { tag: 'current' }));
    state.respond(() => json(recoveredUser));
    await asRecovery(state.auth).establishRecoverySession(recovery);
    assert.equal(state.requests.length, 1);
    assert.equal(state.requests[0]?.url, 'https://auth.test/auth/v1/user');
    assert.equal(state.requests[0]?.method, 'GET');
    assert.equal(
      state.requests[0]?.headers['Authorization'],
      `Bearer ${recovery.access_token}`
    );
  });

  test('changes no state before the token is validated', async () => {
    const state = fixture(makeSession('current', { tag: 'current' }));
    let seen: string | undefined;
    state.respond(() => {
      seen = state.client.getSession()?.user.id;
      return json(recoveredUser);
    });
    await asRecovery(state.auth).establishRecoverySession(recovery);
    assert.equal(seen, 'current');
  });

  test('installs the recovery session after validation', async () => {
    const state = fixture(null);
    state.respond(() => json(recoveredUser));
    const { error } = await asRecovery(state.auth).establishRecoverySession(
      recovery
    );
    assert.equal(error, null);
    assert.equal(
      state.client.getSession()?.access_token,
      recovery.access_token
    );
    assert.equal(
      state.client.getSession()?.refresh_token,
      recovery.refresh_token
    );
  });

  test('announces the recovery session as PASSWORD_RECOVERY', async () => {
    const state = fixture(null);
    state.respond(() => json(recoveredUser));
    await asRecovery(state.auth).establishRecoverySession(recovery);
    assert.deepEqual(
      state.calls.map(([event]) => event),
      ['PASSWORD_RECOVERY']
    );
    assert.equal(state.calls[0]?.[1], state.client.getSession());
  });

  test('a rejected token returns the error', async () => {
    const state = fixture(makeSession('current', { tag: 'current' }));
    state.respond(() => json({ message: 'invalid JWT' }, 401));
    const { error } = await asRecovery(state.auth).establishRecoverySession(
      recovery
    );
    assert.equal(error?.name, 'AuthApiError');
    assert.equal(error?.status, 401);
  });

  test('a rejected token keeps the current session and notifies nobody', async () => {
    const state = fixture(makeSession('current', { tag: 'current' }));
    const before = state.client.getSession();
    state.respond(() => json({ message: 'invalid JWT' }, 401));
    await asRecovery(state.auth).establishRecoverySession(recovery);
    assert.equal(state.client.getSession(), before);
    assert.deepEqual(state.calls, []);
  });
});

describe('MFA recovery mark', () => {
  const pending = () =>
    makeSession('u1', { factors: [factor('verified')], tag: 'pending' });

  test('completeRecovery marks the current session', () => {
    const state = fixture(pending());
    asRecovery(state.auth).mfa.completeRecovery();
    assert.equal(
      (state.client.getSession() as Session & { mfa_recovery?: true })
        .mfa_recovery,
      true
    );
  });

  test('completeRecovery turns a pending session into a verified one', () => {
    const state = fixture(pending());
    asRecovery(state.auth).mfa.completeRecovery();
    assert.equal(
      asRecovery(state.auth).getVerifiedSession(),
      state.client.getSession()
    );
  });

  test('completeRecovery announces MFA_CHALLENGE_VERIFIED once', () => {
    const state = fixture(pending());
    asRecovery(state.auth).mfa.completeRecovery();
    assert.deepEqual(
      state.calls.map(([event]) => event),
      ['MFA_CHALLENGE_VERIFIED']
    );
    assert.equal(state.calls[0]?.[1], state.client.getSession());
  });

  async function refreshed(initial: Session) {
    const state = fixture(initial);
    const done = deferred<void>();
    state.auth.onAuthStateChange((event) => {
      if (event === 'TOKEN_REFRESHED') done.resolve();
    });
    state.respond(() =>
      json({
        access_token: jwt({ exp: inOneHour(), aal: 'aal1', tag: 'renewed' }),
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'renewed-refresh',
        user: initial.user
      })
    );
    const document = globalThis.document as unknown as EventTarget;
    document.dispatchEvent(new Event('visibilitychange'));
    await done.promise;
    return state;
  }

  test('a token refresh keeps the recovery mark', async () => {
    const marked = {
      ...makeSession('u1', {
        factors: [factor('verified')],
        exp: 1,
        tag: 'old'
      }),
      mfa_recovery: true
    } as Session;
    const state = await refreshed(marked);
    const session = state.client.getSession() as Session & {
      mfa_recovery?: true;
    };
    assert.equal(session.refresh_token, 'renewed-refresh');
    assert.equal(session.mfa_recovery, true);
  });

  test('a token refresh does not invent a recovery mark', async () => {
    const state = await refreshed(
      makeSession('u1', { factors: [factor('verified')], exp: 1, tag: 'old' })
    );
    const session = state.client.getSession() as Session & {
      mfa_recovery?: true;
    };
    assert.equal(session.refresh_token, 'renewed-refresh');
    assert.equal(session.mfa_recovery, undefined);
  });
});

describe('cross-tab storage events', () => {
  const mine = () => makeSession('mine', { tag: 'mine' });

  test('a different account notifies once with SIGNED_IN and the new session', async () => {
    const state = fixture(mine());
    const incoming = makeSession('theirs', { tag: 'theirs' });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(incoming));
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_IN', incoming]]);
    assert.deepEqual(state.client.getSession(), incoming);
  });

  test('removing the stored session notifies SIGNED_OUT', async () => {
    const state = fixture(mine());
    emitStorage(state.window, STORAGE_KEY, null);
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
    assert.equal(state.client.getSession(), null);
  });

  test('clearing all storage notifies SIGNED_OUT', async () => {
    const state = fixture(mine());
    emitStorage(state.window, null, null);
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
    assert.equal(state.client.getSession(), null);
  });

  test('new tokens for the same account are adopted without any notification', async () => {
    const state = fixture(mine());
    const renewed = makeSession('mine', { tag: 'renewed' });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(renewed));
    await nextTask();
    const { data } = await state.auth.getSession();
    assert.equal(data.session?.access_token, renewed.access_token);
    assert.equal(data.session?.refresh_token, renewed.refresh_token);
    assert.deepEqual(state.calls, []);
  });

  test('a pending session becoming aal2 for the same user notifies SIGNED_IN', async () => {
    const state = fixture(
      makeSession('mine', { factors: [factor('verified')], tag: 'pending' })
    );
    const verified = makeSession('mine', {
      aal: 'aal2',
      factors: [factor('verified')],
      tag: 'verified'
    });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(verified));
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_IN', verified]]);
  });

  test('a verified session dropping to pending for the same user notifies SIGNED_OUT', async () => {
    const state = fixture(
      makeSession('mine', {
        aal: 'aal2',
        factors: [factor('verified')],
        tag: 'verified'
      })
    );
    const pending = makeSession('mine', {
      factors: [factor('verified')],
      tag: 'pending'
    });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(pending));
    await nextTask();
    assert.deepEqual(
      state.calls.map(([event]) => event),
      ['SIGNED_OUT']
    );
  });

  test('an unrelated storage key is ignored while the auth key is still handled', async () => {
    const state = fixture(mine());
    emitStorage(
      state.window,
      'fen-history',
      JSON.stringify(makeSession('theirs'))
    );
    emitStorage(state.window, STORAGE_KEY, null);
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
  });

  test('adopting a session from another tab never writes localStorage', async () => {
    const state = fixture(mine());
    const setItem = mock.method(state.storage, 'setItem');
    const removeItem = mock.method(state.storage, 'removeItem');
    const incoming = makeSession('theirs', { tag: 'theirs' });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(incoming));
    await nextTask();
    assert.deepEqual(state.client.getSession(), incoming);
    emitStorage(state.window, STORAGE_KEY, null);
    await nextTask();
    assert.equal(state.client.getSession(), null);
    assert.equal(setItem.mock.callCount(), 0);
    assert.equal(removeItem.mock.callCount(), 0);
  });
});

describe('recovery fragment', () => {
  const parse = async (hash: string) =>
    ((await import(FRAGMENT_MODULE)) as FragmentModule).parseRecoveryFragment(
      hash
    );
  const valid =
    '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=bearer&type=recovery';

  test('a complete recovery fragment is parsed', async () => {
    assert.deepEqual(await parse(valid), {
      access_token: 'acc',
      refresh_token: 'ref',
      expires_in: 3600,
      token_type: 'bearer'
    });
  });

  const rejected: Array<[string, string]> = [
    ['empty string', ''],
    ['bare hash', '#'],
    [
      'error fragment',
      '#error=access_denied&error_code=otp_expired&error_description=Link+expired'
    ],
    [
      'signup type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=bearer&type=signup'
    ],
    [
      'missing type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=bearer'
    ],
    [
      'missing access token',
      '#refresh_token=ref&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'empty access token',
      '#access_token=&refresh_token=ref&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'missing refresh token',
      '#access_token=acc&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'empty refresh token',
      '#access_token=acc&refresh_token=&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'missing token type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&type=recovery'
    ],
    [
      'empty token type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=&type=recovery'
    ],
    [
      'missing expiry',
      '#access_token=acc&refresh_token=ref&token_type=bearer&type=recovery'
    ],
    [
      'zero expiry',
      '#access_token=acc&refresh_token=ref&expires_in=0&token_type=bearer&type=recovery'
    ],
    [
      'negative expiry',
      '#access_token=acc&refresh_token=ref&expires_in=-5&token_type=bearer&type=recovery'
    ],
    [
      'fractional expiry',
      '#access_token=acc&refresh_token=ref&expires_in=3600.5&token_type=bearer&type=recovery'
    ],
    [
      'expiry with trailing text',
      '#access_token=acc&refresh_token=ref&expires_in=3600abc&token_type=bearer&type=recovery'
    ],
    [
      'non numeric expiry',
      '#access_token=acc&refresh_token=ref&expires_in=soon&token_type=bearer&type=recovery'
    ]
  ];

  for (const [name, hash] of rejected)
    test(`rejects ${name}`, async () => {
      assert.equal(await parse(hash), null);
    });

  test('the smallest positive expiry is accepted', async () => {
    assert.equal(
      (await parse(valid.replace('expires_in=3600', 'expires_in=1')))
        ?.expires_in,
      1
    );
  });
});

describe('reset password route', () => {
  test('resolves to a real page instead of not found', () => {
    assert.notEqual(pageFor('/auth/reset-password'), notFound);
  });

  test('an unknown auth path still resolves to not found', () => {
    assert.equal(pageFor('/auth/unknown'), notFound);
  });

  test('is described in the SEO table as noindex', () => {
    const seo = getRouteSeo('/auth/reset-password');
    assert.equal(seo.path, '/auth/reset-password');
    assert.equal(seo.noindex, true);
  });

  test('is prerendered', async () => {
    const { PRERENDERED_ROUTES } = (await import(
      ROUTES_MODULE
    )) as RoutesModule;
    assert.equal(PRERENDERED_ROUTES.includes('/auth/reset-password'), true);
  });
});

describe('constant time comparison', () => {
  const equal = async (a: string, b: string) =>
    ((await import(IP_GATE_MODULE)) as IpGateModule).constantTimeEqual(a, b);

  test('equal strings match', async () => {
    assert.equal(await equal('s3cret-value', 's3cret-value'), true);
  });

  test('equal non-ASCII strings match', async () => {
    assert.equal(await equal('şahmat-♞', 'şahmat-♞'), true);
  });

  test('different strings of the same length differ', async () => {
    assert.equal(await equal('s3cret-valuE', 's3cret-value'), false);
  });

  test('a difference only in the first character is detected', async () => {
    assert.equal(await equal('x3cret-value', 's3cret-value'), false);
  });

  test('a prefix does not match the longer string', async () => {
    assert.equal(await equal('s3cret', 's3cret-value'), false);
  });

  test('a longer string does not match its prefix', async () => {
    assert.equal(await equal('s3cret-value', 's3cret'), false);
  });

  test('two empty strings match', async () => {
    assert.equal(await equal('', ''), true);
  });

  test('empty never matches a non-empty string', async () => {
    assert.equal(await equal('', 'a'), false);
    assert.equal(await equal('a', ''), false);
  });
});

describe('stored sessions', () => {
  const valid = makeSession('stored', {
    aal: 'aal2',
    factors: [factor('verified'), factor('unverified')]
  });
  const malformed: [string, string][] = [
    ['invalid JSON', '{'],
    ['an array', '[]'],
    ['a string', '"text"'],
    ['an empty object', '{}'],
    [
      'a missing access token',
      JSON.stringify({ ...valid, access_token: undefined })
    ],
    [
      'a missing refresh token',
      JSON.stringify({ ...valid, refresh_token: undefined })
    ],
    ['an invalid token type', JSON.stringify({ ...valid, token_type: 1 })],
    ['a blank token type', JSON.stringify({ ...valid, token_type: ' ' })],
    ['an invalid expiry', JSON.stringify({ ...valid, expires_in: '3600' })],
    ['a negative expiry', JSON.stringify({ ...valid, expires_in: -1 })],
    [
      'a nonfinite expiry',
      `{"expires_in":1e999,${JSON.stringify({ ...valid, expires_in: undefined }).slice(1)}`
    ],
    ['a missing user', JSON.stringify({ ...valid, user: undefined })],
    [
      'an invalid user ID',
      JSON.stringify({ ...valid, user: { ...valid.user, id: 42 } })
    ],
    [
      'a non-array MFA factor list',
      JSON.stringify({ ...valid, user: { ...valid.user, factors: {} } })
    ],
    [
      'a null MFA factor',
      JSON.stringify({ ...valid, user: { ...valid.user, factors: [null] } })
    ],
    [
      'an unknown MFA factor status',
      JSON.stringify({
        ...valid,
        user: {
          ...valid.user,
          factors: [{ ...factor('verified'), status: 'unknown' }]
        }
      })
    ]
  ];

  for (const [reason, raw] of malformed) {
    test(`startup rejects a stored session with ${reason}`, async () => {
      mock.method(console, 'error', () => {});
      const state = fixture(null, raw);
      assert.equal((await state.auth.getSession()).data.session, null, reason);
      assert.equal(state.auth.getVerifiedSession(), null);
      assert.deepEqual(state.initialCalls, [['INITIAL_SESSION', null]]);
      assert.deepEqual(state.calls, []);
      assert.deepEqual(state.requests, []);
    });

    test(`a storage event with ${reason} clears an active session`, async () => {
      const state = fixture(valid);
      emitStorage(state.window, STORAGE_KEY, raw);
      await nextTask();
      assert.equal((await state.auth.getSession()).data.session, null, reason);
      assert.equal(state.auth.getVerifiedSession(), null);
      assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
      assert.deepEqual(state.requests, []);
    });
  }

  test('startup without a stored session stays signed out', async () => {
    const state = fixture(null);
    assert.equal((await state.auth.getSession()).data.session, null);
    assert.deepEqual(state.initialCalls, [['INITIAL_SESSION', null]]);
    assert.deepEqual(state.requests, []);
  });

  test('startup restores a valid stored session unchanged', async () => {
    const state = fixture(null, JSON.stringify(valid));
    assert.deepEqual((await state.auth.getSession()).data.session, valid);
    assert.deepEqual(state.auth.getVerifiedSession(), valid);
    assert.deepEqual(state.initialCalls, [['INITIAL_SESSION', valid]]);
    assert.deepEqual(state.requests, []);
  });

  test('startup restores a valid stored session without MFA factors', async () => {
    const user = { ...valid.user };
    delete user.factors;
    const session = { ...valid, user };
    const state = fixture(null, JSON.stringify(session));
    assert.deepEqual((await state.auth.getSession()).data.session, session);
    assert.deepEqual(state.auth.getVerifiedSession(), session);
  });
});

describe('account requests follow the Supabase Auth API', () => {
  test('a new password is sent with PUT, the only method the server accepts', async () => {
    const before = makeSession('u1');
    const state = fixture(before);
    state.respond(() => json({ ...before.user, email: 'new@example.test' }));
    const { error } = await state.auth.updateUser({ password: 'new-password' });
    assert.equal(error, null);
    assert.deepEqual(
      state.requests.map(({ method, url, body }) => [method, url, body]),
      [
        [
          'PUT',
          'https://auth.test/auth/v1/user',
          JSON.stringify({ password: 'new-password' })
        ]
      ]
    );
    const after = state.client.getSession();
    assert.equal(after?.user.email, 'new@example.test');
    assert.notEqual(after, before);
    assert.deepEqual(state.calls, [['USER_UPDATED', after]]);
  });

  test('a reset link returns to the reset page through redirect_to', async () => {
    const state = fixture(null);
    await state.auth.resetPasswordForEmail('a@example.test', {
      redirectTo: 'https://chessvision.org/auth/reset-password'
    });
    assert.equal(
      state.requests[0]?.url,
      'https://auth.test/auth/v1/recover?redirect_to=https%3A%2F%2Fchessvision.org%2Fauth%2Freset-password'
    );
  });

  test('signing out everywhere reports a failure and keeps the session', async () => {
    const session = makeSession('u1');
    const state = fixture(session);
    state.respond(() => json({ message: 'down' }, 500));
    const { error } = await state.auth.signOut({ scope: 'global' });
    assert.equal(error?.status, 500);
    assert.equal(state.client.getSession(), session);
    assert.deepEqual(state.calls, []);
  });

  test('signing out of this browser works even when the server fails', async () => {
    const state = fixture(makeSession('u1'));
    state.respond(() => json({ message: 'down' }, 500));
    const { error } = await state.auth.signOut();
    assert.equal(error, null);
    assert.equal(state.client.getSession(), null);
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
  });
});

describe('failed token refresh', () => {
  async function refreshWith(response: () => Response) {
    mock.method(console, 'warn', () => {});
    mock.method(console, 'error', () => {});
    const expired = makeSession('u1', { exp: 1 });
    const state = fixture(expired);
    state.respond(response);
    const document = globalThis.document as unknown as EventTarget;
    document.dispatchEvent(new Event('visibilitychange'));
    await nextTask();
    await nextTask();
    return { state, expired };
  }

  for (const [reason, response] of [
    [
      'the device is offline',
      () => {
        throw new TypeError('Failed to fetch');
      }
    ],
    ['the server is down', () => json({ message: 'down' }, 503)],
    ['requests are limited', () => json({ message: 'slow down' }, 429)]
  ] as [string, () => Response][])
    test(`keeps the user signed in and retries when ${reason}`, async () => {
      mock.timers.enable({ apis: ['setTimeout'] });
      const { state, expired } = await refreshWith(response);
      assert.equal(state.client.getSession(), expired);
      assert.deepEqual(state.calls, []);
      assert.equal(state.requests.length, 1);
      mock.timers.tick(30_000);
      await nextTask();
      assert.equal(state.requests.length, 2);
      mock.timers.reset();
    });

  test('signs out when the server rejects the refresh token', async () => {
    const { state } = await refreshWith(() =>
      json({ message: 'Invalid Refresh Token' }, 400)
    );
    assert.equal(state.client.getSession(), null);
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
  });
});
