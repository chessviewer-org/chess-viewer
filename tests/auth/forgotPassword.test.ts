import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import { callsTo, onSupabase } from '@tests/support/fakeSupabase';

import { mainText } from './authFlowSetup';

const RECOVER = '/auth/v1/recover';

async function request(email: string) {
  await visit('/auth/forgot-password');
  user.type(screen.getByLabelText('Email'), email);
  user.click(screen.getByRole('button', { name: 'Send reset link' }));
}

const fieldError = () =>
  document.getElementById('forgot-email-error')?.textContent;

describe('Forgot password', () => {
  test('sends the trimmed address with the reset page as the target', async () => {
    await request(' player@chessviewer.test ');
    await waitFor(
      () => mainText().includes('If an account exists for that address'),
      'the confirmation'
    );
    const [call, ...rest] = callsTo('POST', RECOVER);
    assert.deepEqual(rest, []);
    assert.equal(
      (call!.body as { email: string }).email,
      'player@chessviewer.test'
    );
    assert.equal(
      new URLSearchParams(call!.search).get('redirect_to'),
      'https://chessviewer.test/auth/reset-password'
    );
  });

  test('refuses a malformed address without a request', async () => {
    await request('player');
    const message = await waitFor(fieldError, 'the field error');
    assert.equal(message, 'Please enter a valid email address.');
    assert.deepEqual(callsTo('POST', RECOVER), []);
    assert.equal(
      screen.getByLabelText('Email').getAttribute('aria-invalid'),
      'true'
    );
  });

  test('shows a server refusal and lets the visitor retry', async () => {
    onSupabase('POST', RECOVER, () => ({
      status: 429,
      body: { message: 'Email rate limit exceeded' }
    }));
    await request('player@chessviewer.test');
    assert.equal(
      await waitFor(fieldError, 'the server error'),
      'Email rate limit exceeded'
    );
    assert.equal(
      screen.getByRole('button', { name: 'Send reset link' }).disabled,
      false
    );
    assert.doesNotMatch(mainText(), /If an account exists/);
  });
});
