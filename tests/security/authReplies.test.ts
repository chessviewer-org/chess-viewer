import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  factor,
  fixture,
  json,
  makeSession
} from '@tests/security/authSessionSetup';

const LOGIN = { email: 'a@example.test', password: 'pw' };
const SIGNED_OUT = { user: null, session: null };
const events = ({ calls }: ReturnType<typeof fixture>) =>
  calls.map(([event]) => event);

describe('answers of the sign-in server', () => {
  test('signing up signs in only when a session comes back', async () => {
    const state = fixture(null);
    const session = makeSession('u1');
    state.respond(() => json(session.user));
    assert.deepEqual(await state.auth.signUp(LOGIN), {
      data: { user: session.user, session: null },
      error: null
    });
    assert.deepEqual(events(state), []);
    state.respond(() => json({ user: session.user, session }));
    await state.auth.signUp(LOGIN);
    assert.deepEqual(events(state), ['SIGNED_IN']);
    assert.deepEqual(state.client.getSession(), session);
  });

  test('an empty answer never signs anybody in', async () => {
    const state = fixture(null);
    assert.deepEqual(await state.auth.signInWithPassword(LOGIN), {
      data: SIGNED_OUT,
      error: null
    });
    const { expires_in, token_type } = makeSession('u1');
    assert.deepEqual(
      await state.auth.establishRecoverySession({
        access_token: 'a',
        refresh_token: 'r',
        expires_in,
        token_type
      }),
      {
        error: {
          name: 'AuthSessionMissingError',
          message: 'Auth session missing!'
        }
      }
    );
    assert.deepEqual([events(state), state.client.getSession()], [[], null]);
  });

  test('checking the password again does not change the session', async () => {
    const session = makeSession('u1');
    const state = fixture(session);
    state.respond(() => json(makeSession('u1', { tag: 'two' })));
    const { data } = await state.auth.confirmPassword(LOGIN);
    assert.equal(data.session?.refresh_token, 'refresh-u1-two');
    assert.equal(state.client.getSession(), session);
  });

  test('a correct code replaces the session, a wrong one does not', async () => {
    const pending = makeSession('u1', { factors: [factor('verified')] });
    const state = fixture(pending);
    const verify = () =>
      state.auth.mfa.verify({ factorId: 'f', challengeId: 'c', code: '123' });
    for (const reply of [
      () => json({ message: 'wrong' }, 422),
      () => json({})
    ]) {
      state.respond(reply);
      await verify();
      assert.equal(state.client.getSession(), pending);
    }
    const full = makeSession('u1', { aal: 'aal2', tag: 'two' });
    state.respond(() => json(full));
    assert.equal((await verify()).error, null);
    assert.deepEqual(state.client.getSession(), full);
    assert.deepEqual(events(state), ['MFA_CHALLENGE_VERIFIED']);
    assert.deepEqual(
      [state.requests.at(-1)?.url, state.requests.at(-1)?.body],
      [
        'https://auth.test/auth/v1/factors/f/verify',
        JSON.stringify({ challenge_id: 'c', code: '123' })
      ]
    );
  });

  test('changed details are kept in the session', async () => {
    const session = makeSession('u1');
    const state = fixture(session);
    const user = { ...session.user, email: 'new@example.test' };
    await state.auth.updateUser({ email: user.email });
    assert.equal(state.client.getSession(), session);
    state.respond(() => json(user));
    await state.auth.updateUser({ email: user.email });
    assert.deepEqual(state.client.getSession(), { ...session, user });
    assert.deepEqual(events(state), ['USER_UPDATED']);
  });
});
