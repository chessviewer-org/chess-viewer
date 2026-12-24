import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import { ModalProvider } from '@/ui/Modal/ModalProvider';
import { ChangePassword } from '@/views/settings/components/security/ChangePassword';

import { settle, waitFor } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  resetSupabase,
  testUser
} from '@tests/support/fakeSupabase';
import { captureConsole } from '@tests/support/globals';

const USER = '/auth/v1/user';
const RECOVER = '/auth/v1/recover';
const fail = () => ({ status: 500, body: { message: 'down' } });

let changed = 0;

function mount(email: string | undefined = testUser.email) {
  render(
    h(
      ModalProvider,
      null,
      h(ChangePassword, { email, onChanged: () => changed++ })
    )
  );
}

const update = () => screen.getByRole('button', { name: /^Updat/ });
const first = () => screen.getByLabelText('New password');
const second = () => screen.getByLabelText('Confirm new password');
const dialogTitle = () =>
  screen.queryByRole('dialog')?.querySelector('h3')?.textContent;

function fill(password: string, confirmation = password) {
  user.type(first(), password);
  user.type(second(), confirmation);
}

describe('changing the password', () => {
  beforeEach(async () => {
    changed = 0;
    resetSupabase();
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
  });
  afterEach(async () => {
    cleanup();
    await supabase.auth.signOut();
  });

  test('takes 8 to 128 characters typed twice', () => {
    mount();
    const cases: Array<[string, string, boolean]> = [
      ['1234567', '1234567', true],
      ['12345678', '12345678', false],
      ['12345678', '12345679', true],
      ['x'.repeat(128), 'x'.repeat(128), false],
      ['x'.repeat(129), 'x'.repeat(129), true]
    ];
    for (const [password, confirmation, disabled] of cases) {
      fill(password, confirmation);
      assert.equal(update().disabled, disabled, password);
    }
  });

  test('a different confirmation is explained once something is typed', () => {
    mount();
    user.type(first(), '12345678');
    assert.equal(second().getAttribute('aria-invalid'), 'false');
    assert.equal(second().hasAttribute('aria-describedby'), false);
    user.type(second(), '1');
    assert.equal(second().getAttribute('aria-invalid'), 'true');
    assert.equal(
      document.getElementById(second().getAttribute('aria-describedby')!)
        ?.textContent,
      'Passwords do not match.'
    );
  });

  test('Enter saves once, clears the fields and says so', async () => {
    mount();
    fill('12345678');
    user.keyDown(second(), 'a');
    assert.equal(update().textContent, 'Update password');
    user.keyDown(second(), 'Enter');
    assert.equal(update().textContent, 'Updating…');
    assert.equal(first().disabled, true);
    user.keyDown(second(), 'Enter');
    await waitFor(() => dialogTitle() === 'Password updated', 'the notice');
    assert.deepEqual(
      callsTo('PUT', USER).map(({ body }) => body),
      [{ password: '12345678' }]
    );
    assert.deepEqual([first().value, second().value], ['', '']);
    assert.equal(changed, 1);
    user.keyDown(second(), 'Enter');
    await settle();
    assert.equal(callsTo('PUT', USER).length, 1);
  });

  test('a failure keeps the text and can be tried again', async (t) => {
    const warnings = captureConsole(t, 'warn');
    onSupabase('PUT', USER, fail);
    mount();
    fill('12345678');
    user.click(update());
    await waitFor(
      () => dialogTitle() === 'Could not change password',
      'the error'
    );
    assert.equal(warnings().length, 1);
    assert.equal(first().value, '12345678');
    assert.equal(update().disabled, false);
    assert.equal(changed, 0);
  });

  test('a reset link is requested once and reported', async (t) => {
    const warnings = captureConsole(t, 'warn');
    mount();
    const reset = () =>
      screen.getByRole('button', { name: /reset link|Sending/ });
    user.click(reset());
    assert.equal(reset().disabled, true);
    await waitFor(() => dialogTitle() === 'Check your inbox', 'the notice');
    assert.match(
      screen.getByRole('dialog').textContent,
      /We sent a password reset link to player@chessviewer\.test\./
    );
    assert.equal(callsTo('POST', RECOVER).length, 1);
    assert.equal(reset().disabled, false);
    cleanup();
    onSupabase('POST', RECOVER, fail);
    mount();
    user.click(reset());
    await waitFor(
      () => dialogTitle() === 'Could not send reset email',
      'the error'
    );
    assert.equal(warnings().length, 1);
  });

  test('without an address there is nothing to send', async () => {
    render(
      h(
        ModalProvider,
        null,
        h(ChangePassword, { email: undefined, onChanged: () => {} })
      )
    );
    user.click(screen.getByRole('button', { name: 'Email a reset link' }));
    await settle();
    assert.equal(callsTo('POST', RECOVER).length, 0);
  });
});
