import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { isMfaPending, verifiedSession } from '@/modules/auth/core/authUtils';
import { type Session } from '@/modules/auth/core/Supabase';

import { deferred } from '@tests/support/globals';

import {
  asRecovery,
  factor,
  fixture,
  inOneHour,
  json,
  jwt,
  makeSession,
  type RecoveryFragment,
  STORAGE_KEY
} from './authSessionSetup';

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
