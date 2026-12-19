import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  testSession,
  testUser,
  verifiedFactor
} from '@tests/support/fakeSupabase';

import { PASSWORD, path, twoFactorUser } from './authFlowSetup';

describe('Two-factor challenge', () => {
  async function challenge() {
    onSupabase('POST', '/auth/v1/token', () => ({
      body: testSession(twoFactorUser)
    }));
    onSupabase('GET', '/auth/v1/user', () => ({ body: twoFactorUser }));
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: PASSWORD
    });
    await visit('/auth/mfa', 'live');
  }

  test('verifies the authenticator code and finishes signing in', async () => {
    await challenge();
    user.type(screen.getByLabelText('Authenticator code'), '123456');
    user.click(screen.getByRole('button', { name: 'Verify & Sign In' }));
    await waitFor(() => path() === '/', 'the redirect home');
    assert.deepEqual(
      callsTo('POST', `/auth/v1/factors/${verifiedFactor.id}/verify`)[0]!.body,
      { challenge_id: 'challenge-1', code: '123456' }
    );
  });

  test('rejects a backup code the server does not accept', async (context) => {
    const log = context.mock.method(console, 'error', () => {});
    onSupabase('POST', '/rest/v1/rpc/verify_recovery_code', () => ({
      body: false
    }));
    await challenge();
    user.click(
      screen.getByRole('button', { name: 'Use a backup code instead' })
    );
    await settle();
    const field = screen.getAllByRole('textbox')[0]!;
    user.type(field, ' aaaa-1111 ');
    user.click(
      screen
        .getAllByRole('button')
        .find((b) => b.textContent.startsWith('Verify'))!
    );
    await waitFor(() => screen.queryByRole('alert'), 'the error');
    assert.equal(
      screen.getByRole('alert').textContent,
      'Invalid or already used backup code.'
    );
    assert.equal(path(), '/auth/mfa');
    assert.deepEqual(
      callsTo('POST', '/rest/v1/rpc/verify_recovery_code')[0]!.body,
      {
        code: 'AAAA-1111'
      }
    );
    assert.deepEqual(
      log.mock.calls.map(({ arguments: [message, error] }) => [
        message,
        String(error)
      ]),
      [
        [
          'MFA verification error:',
          'Error: Invalid or already used backup code.'
        ]
      ]
    );
  });
});

describe('Two-factor challenge outcomes', () => {
  async function challengeAs(account: typeof testUser) {
    onSupabase('POST', '/auth/v1/token', () => ({
      body: testSession(account)
    }));
    onSupabase('GET', '/auth/v1/user', () => ({ body: account }));
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: PASSWORD
    });
    await visit('/auth/mfa', 'live');
  }

  async function submitAndReadError() {
    user.click(screen.getByRole('button', { name: 'Verify & Sign In' }));
    await waitFor(() => screen.queryByRole('alert'), 'the error');
    return screen.getByRole('alert').textContent;
  }

  test('a wrong authenticator code is reported without leaving the page', async (context) => {
    const log = context.mock.method(console, 'error', () => {});
    onSupabase('POST', `/auth/v1/factors/${verifiedFactor.id}/verify`, () => ({
      status: 400,
      body: {
        code: 'mfa_verification_failed',
        message: 'Invalid TOTP code entered'
      }
    }));
    await challengeAs(twoFactorUser);
    user.type(screen.getByLabelText('Authenticator code'), '000000');
    assert.equal(await submitAndReadError(), 'Invalid verification code.');
    assert.equal(path(), '/auth/mfa');
    assert.equal(log.mock.callCount(), 1);
  });

  test('an account without a verified factor cannot pass the challenge', async (context) => {
    const log = context.mock.method(console, 'error', () => {});
    await challengeAs({
      ...testUser,
      factors: [{ ...verifiedFactor, status: 'unverified' }]
    });
    user.type(screen.getByLabelText('Authenticator code'), '123456');
    assert.equal(await submitAndReadError(), 'No verified TOTP factor found.');
    assert.equal(
      callsTo('POST', `/auth/v1/factors/${verifiedFactor.id}/challenge`).length,
      0
    );
    assert.equal(log.mock.callCount(), 1);
  });

  test('an accepted backup code signs in, and the app code can be chosen again', async () => {
    onSupabase('POST', '/rest/v1/rpc/verify_recovery_code', () => ({
      body: true
    }));
    await challengeAs(twoFactorUser);
    user.click(
      screen.getByRole('button', { name: 'Use a backup code instead' })
    );
    await settle();
    assert.ok(
      screen.getByRole('heading', { name: 'Backup Code Verification' })
    );
    assert.equal(
      screen.getByLabelText('Backup recovery code').getAttribute('maxlength'),
      '16'
    );
    user.click(screen.getByRole('button', { name: 'Use authenticator app' }));
    await settle();
    assert.ok(
      screen.getByRole('heading', { name: 'Two-Factor Authentication' })
    );
    user.click(
      screen.getByRole('button', { name: 'Use a backup code instead' })
    );
    await settle();
    user.type(screen.getByLabelText('Backup recovery code'), 'bbbb2222');
    user.click(screen.getByRole('button', { name: 'Verify & Sign In' }));
    await waitFor(() => path() === '/', 'the redirect home');
    assert.deepEqual(
      callsTo('POST', '/rest/v1/rpc/verify_recovery_code')[0]!.body,
      { code: 'BBBB2222' }
    );
  });
});
