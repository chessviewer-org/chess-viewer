import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  testSession,
  testUser,
  verifiedFactor
} from '@tests/support/fakeSupabase';

import {
  mainText,
  PASSWORD,
  path,
  signIn,
  twoFactorUser
} from './authFlowSetup';

describe('Sign in', () => {
  test('shows the server error and stays on the page for a wrong password', async () => {
    onSupabase('POST', '/auth/v1/token', () => ({
      status: 400,
      body: {
        error: 'invalid_grant',
        error_description: 'Invalid login credentials'
      }
    }));
    await signIn('wrong password!');
    await waitFor(() => screen.queryByRole('alert'), 'the form error');
    assert.equal(
      screen.getByRole('alert').textContent,
      'Invalid login credentials'
    );
    assert.equal(path(), '/auth/sign-in');
  });

  test('signs in with the trimmed email and returns to the editor', async () => {
    await signIn();
    await waitFor(() => path() === '/', 'the redirect home');
    assert.deepEqual(callsTo('POST', '/auth/v1/token')[0]!.body, {
      email: testUser.email,
      password: PASSWORD
    });
  });

  test('asks for the second factor when the account has one', async () => {
    onSupabase('POST', '/auth/v1/token', () => ({
      body: testSession(twoFactorUser)
    }));
    onSupabase('GET', '/auth/v1/user', () => ({ body: twoFactorUser }));
    await signIn();
    await waitFor(() => path() === '/auth/mfa', 'the MFA redirect');
    await waitFor(
      () => mainText().includes('Two-Factor Authentication'),
      'the MFA page'
    );
    assert.match(
      mainText(),
      /Enter the 6-digit code from your authenticator app\./
    );
    assert.equal(
      callsTo('POST', `/auth/v1/factors/${verifiedFactor.id}/verify`).length,
      0
    );
  });
});

describe('Sign up', () => {
  async function fill(password: string, confirm: string) {
    await visit('/auth/sign-up', 'live');
    user.type(screen.getByLabelText('Email'), 'new@chessviewer.test');
    user.type(screen.getByLabelText('Password'), password);
    user.type(screen.getByLabelText('Confirm Password'), confirm);
    user.click(screen.getByRole('button', { name: 'Create Account' }));
    await settle();
  }

  test('refuses mismatched passwords without calling the server', async () => {
    await fill(PASSWORD, `${PASSWORD}!`);
    assert.match(mainText(), /Passwords do not match\./);
    assert.equal(callsTo('POST', '/auth/v1/signup').length, 0);
  });

  test('reports an address that already has an account', async () => {
    await fill(PASSWORD, PASSWORD);
    await waitFor(
      () => mainText().includes('An account with this email already exists.'),
      'the error'
    );
    assert.equal(path(), '/auth/sign-up');
  });

  test('asks a new user to confirm their email', async () => {
    onSupabase('POST', '/auth/v1/signup', ({ body }) => ({
      body: {
        ...testUser,
        email: (body as { email: string }).email,
        identities: [{ id: 'identity-1' }]
      }
    }));
    await fill(PASSWORD, PASSWORD);
    await waitFor(
      () =>
        mainText().includes(
          'We sent a confirmation link to finish setting up your account.'
        ),
      'the notice'
    );
    assert.deepEqual(callsTo('POST', '/auth/v1/signup')[0]!.body, {
      email: 'new@chessviewer.test',
      password: PASSWORD
    });
  });
});
