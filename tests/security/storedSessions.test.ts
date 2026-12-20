import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { nextTask } from '@tests/support/globals';

import {
  emitStorage,
  factor,
  fixture,
  json,
  makeSession,
  STORAGE_KEY
} from './authSessionSetup';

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
