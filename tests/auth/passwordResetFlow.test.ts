import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import { callsTo, onSupabase, testSession } from '@tests/support/fakeSupabase';

import { mainText, PASSWORD, path } from './authFlowSetup';

describe('Password reset link', () => {
  test('explains that a link without recovery tokens cannot be used', async () => {
    await visit('/auth/reset-password', 'live');
    assert.match(mainText(), /Link invalid or expired/);
    assert.ok(screen.getByRole('link', { name: 'Request a new reset link' }));
  });

  test('accepts a recovery link, hides its tokens and saves the new password', async () => {
    const { access_token } = testSession();
    await visit(
      `/auth/reset-password#access_token=${access_token}&refresh_token=r1&token_type=bearer&expires_in=3600&type=recovery`,
      'live'
    );
    await waitFor(
      () => screen.queryByRole('button', { name: /Password/ }),
      'the reset form'
    );
    assert.equal(window.location.hash, '');
    const [password, confirm] = document.querySelectorAll<HTMLInputElement>(
      'main input[type="password"]'
    );
    user.type(password!, 'short');
    user.type(confirm!, 'short');
    user.click(screen.getByRole('button', { name: /Password/ }));
    await settle();
    assert.match(mainText(), /Password must be at least \d+ characters\./);
    user.type(password!, PASSWORD);
    user.type(confirm!, PASSWORD);
    user.click(screen.getByRole('button', { name: /Password/ }));
    await waitFor(() => path() === '/', 'the redirect home');
    assert.deepEqual(callsTo('PUT', '/auth/v1/user')[0]!.body, {
      password: PASSWORD
    });
  });

  async function openRecoveryLink() {
    const { access_token } = testSession();
    await visit(
      `/auth/reset-password#access_token=${access_token}&refresh_token=r1&token_type=bearer&expires_in=3600&type=recovery`,
      'live'
    );
    await waitFor(
      () => screen.queryByRole('button', { name: 'Update Password' }),
      'the reset form'
    );
  }

  test('each invalid new password names its problem and a server refusal is shown', async () => {
    onSupabase('PUT', '/auth/v1/user', () => ({
      status: 422,
      body: {
        code: 'same_password',
        message: 'New password should be different from the old password.'
      }
    }));
    await openRecoveryLink();
    const password = screen.getByLabelText('New Password');
    const confirm = screen.getByLabelText('Confirm Password');
    const submit = async () => {
      user.click(screen.getByRole('button', { name: 'Update Password' }));
      await settle();
    };
    await submit();
    assert.match(mainText(), /Password is required\./);
    user.type(password, 'x'.repeat(129));
    user.type(confirm, 'x'.repeat(129));
    await submit();
    assert.match(mainText(), /Password must be at most 128 characters\./);
    user.type(password, PASSWORD);
    user.type(confirm, `${PASSWORD}?`);
    await submit();
    assert.match(mainText(), /Passwords do not match\./);
    assert.doesNotMatch(mainText(), /Password must be/);
    assert.equal(callsTo('PUT', '/auth/v1/user').length, 0);
    user.type(confirm, PASSWORD);
    await submit();
    await waitFor(
      () => callsTo('PUT', '/auth/v1/user').length === 1,
      'the update'
    );
    await settle();
    assert.doesNotMatch(mainText(), /Passwords do not match/);
    assert.match(
      mainText(),
      /New password should be different from the old password\./
    );
    assert.equal(path(), '/auth/reset-password');
  });

  test('a recovery link the server refuses is treated as expired', async () => {
    onSupabase('GET', '/auth/v1/user', () => ({
      status: 401,
      body: { code: 'bad_jwt', message: 'invalid JWT' }
    }));
    const { access_token } = testSession();
    await visit(
      `/auth/reset-password#access_token=${access_token}&refresh_token=r1&token_type=bearer&expires_in=3600&type=recovery`,
      'live'
    );
    await waitFor(
      () => mainText().includes('Link invalid or expired'),
      'the expired notice'
    );
    assert.equal(window.location.hash, '');
  });
});
