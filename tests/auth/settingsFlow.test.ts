import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  RECOVERY_CODES,
  resetSupabase,
  signedIn,
  testUser,
  verifiedFactor
} from '@tests/support/fakeSupabase';

beforeEach(async () => {
  await resetBrowser();
  resetSupabase();
});
afterEach(async () => {
  cleanup();
  await supabase.auth.signOut();
});

async function openSection(name: string) {
  await visit('/settings', signedIn());
  user.click(screen.getByRole('tab', { name }));
  await settle(50);
}

function mainText() {
  return document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');
}

describe('Settings account', () => {
  test('shows the signed-in identity and account details', async () => {
    await openSection('Account');
    const text = mainText();
    for (const fact of [
      'Ada Player',
      testUser.email!,
      'Sign-in methodEmail',
      `User ID${testUser.id}`,
      'Support Verification ID00000000'
    ])
      assert.ok(text.includes(fact), fact);
    assert.match(text, /Member sinceJan 10, 2026/);
  });

  test('saves the display name as plain text, not escaped markup', async () => {
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
    await visit('/settings', 'live');
    await waitFor(
      () => mainText().includes('Ada Player'),
      'the loaded profile'
    );
    user.click(screen.getByRole('button', { name: 'Edit display name' }));
    await settle();
    user.type(
      screen.getByLabelText('Display name'),
      '  Ada   <b>Lovelace</b>  '
    );
    user.click(screen.getByRole('button', { name: 'Save display name' }));
    await waitFor(
      () => callsTo('POST', '/rest/v1/profiles').length === 1,
      'the profile upsert'
    );
    assert.deepEqual(callsTo('POST', '/rest/v1/profiles')[0]!.body, {
      user_id: testUser.id,
      display_name: 'Ada <b>Lovelace</b>'
    });
  });

  test('a name that could not be saved stays in the form with the reason', async () => {
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
    await visit('/settings', 'live');
    await waitFor(
      () => mainText().includes('Ada Player'),
      'the loaded profile'
    );
    onSupabase('POST', '/rest/v1/profiles', () => ({
      status: 500,
      body: { message: 'down' }
    }));
    user.click(screen.getByRole('button', { name: 'Edit display name' }));
    await settle();
    user.type(screen.getByLabelText('Display name'), 'Bea');
    user.click(screen.getByRole('button', { name: 'Save display name' }));
    await waitFor(
      () => mainText().includes('The name could not be saved.'),
      'the reason'
    );
    assert.equal(screen.getByLabelText('Display name').value, 'Bea');
  });

  test('sends a confirmation to a new email address', async () => {
    await openSection('Account');
    user.type(screen.getByLabelText('Email Address'), 'new@chessviewer.test');
    user.click(screen.getByRole('button', { name: 'Update Email' }));
    await waitFor(
      () => callsTo('PUT', '/auth/v1/user').length === 1,
      'the update'
    );
    assert.deepEqual(callsTo('PUT', '/auth/v1/user')[0]!.body, {
      email: 'new@chessviewer.test'
    });
  });

  test('deletes the account only after the password is confirmed', async () => {
    await openSection('Account');
    user.click(screen.getByRole('button', { name: 'Delete Account' }));
    const dialog = await waitFor(
      () => screen.queryByRole('dialog'),
      'the dialog'
    );
    assert.match(dialog.textContent, /This is your last chance/);
    user.type(screen.getByLabelText('Current Password'), 'correct horse');
    user.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(
      () => callsTo('POST', '/rest/v1/rpc/delete_own_account').length === 1,
      'the deletion'
    );
    const [check] = callsTo('POST', '/auth/v1/token');
    assert.deepEqual(check!.body, {
      email: testUser.email,
      password: 'correct horse'
    });
  });
});

describe('Settings security', () => {
  test('rejects mismatched passwords and saves a matching one', async () => {
    await openSection('Security');
    user.type(screen.getByLabelText('New password'), 'a-strong-pass-1');
    user.type(screen.getByLabelText('Confirm new password'), 'a-strong-pass-2');
    user.click(screen.getByRole('button', { name: 'Update password' }));
    await settle(50);
    assert.deepEqual(callsTo('PUT', '/auth/v1/user'), []);
    assert.match(mainText(), /match/i);
    user.type(screen.getByLabelText('Confirm new password'), 'a-strong-pass-1');
    user.click(screen.getByRole('button', { name: 'Update password' }));
    await waitFor(
      () => callsTo('PUT', '/auth/v1/user').length === 1,
      'the update'
    );
    assert.deepEqual(callsTo('PUT', '/auth/v1/user')[0]!.body, {
      password: 'a-strong-pass-1'
    });
    await waitFor(
      () => callsTo('GET', '/rest/v1/security_events').length === 2,
      'the activity to be read again'
    );
  });

  test('emails a reset link to the account address', async () => {
    await openSection('Security');
    user.click(screen.getByRole('button', { name: 'Email a reset link' }));
    await waitFor(
      () => callsTo('POST', '/auth/v1/recover').length === 1,
      'the request'
    );
    assert.equal(
      (callsTo('POST', '/auth/v1/recover')[0]!.body as { email: string }).email,
      testUser.email
    );
  });

  test('starts two-factor enrolment and shows the setup secret', async () => {
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
    await openSection('Security');
    user.click(screen.getByRole('button', { name: 'Set up 2FA' }));
    await waitFor(
      () => callsTo('POST', '/auth/v1/factors').length === 1,
      'enrolment'
    );
    await waitFor(() => mainText().includes('JBSWY3DPEHPK3PXP'), 'the secret');
    const { friendly_name: name, ...enrolment } = callsTo(
      'POST',
      '/auth/v1/factors'
    )[0]!.body as { friendly_name: string };
    assert.deepEqual(enrolment, { factor_type: 'totp', issuer: 'ChessViewer' });
    assert.match(name, /^player@chessviewer\.test \(\w+\)$/);
    assert.match(
      mainText(),
      /Scan QR Code.*Or enter this setup key manually:JBSWY3DPEHPK3PXP/
    );
    user.type(screen.getByLabelText('Verification Code'), '123456');
    user.click(screen.getByRole('button', { name: 'Verify and Enable' }));
    await waitFor(
      () => callsTo('POST', '/auth/v1/factors/factor-new/verify').length === 1,
      'the verification'
    );
    assert.deepEqual(
      callsTo('POST', '/auth/v1/factors/factor-new/challenge').length,
      1
    );
    assert.deepEqual(
      callsTo('POST', '/auth/v1/factors/factor-new/verify')[0]!.body,
      { challenge_id: 'challenge-1', code: '123456' }
    );
    await waitFor(
      () => RECOVERY_CODES.every((code) => mainText().includes(code)),
      'the backup codes'
    );
    user.click(screen.getByRole('button', { name: 'Copy BBBB-2222' }));
    await waitFor(
      () => screen.queryByRole('button', { name: 'Copied BBBB-2222' }),
      'the copied state'
    );
    assert.equal(clipboard.text, 'BBBB-2222');
    user.click(screen.getByRole('button', { name: 'Download Codes' }));
    assert.equal(downloads.length, 1);
    assert.equal(downloads[0]!.name, 'chessviewer-backup-codes.txt');
    assert.match(
      await downloads[0]!.blob!.text(),
      /^ChessViewer 2FA Backup Codes\n[^]*\nAAAA-1111\nBBBB-2222\nCCCC-3333$/
    );
    user.click(screen.getByRole('button', { name: 'I have saved them' }));
    await waitFor(
      () => screen.queryByRole('button', { name: 'Disable 2FA' }),
      'the enabled status'
    );
    user.click(screen.getByRole('button', { name: 'Disable 2FA' }));
    await waitFor(
      () => callsTo('DELETE', '/auth/v1/factors/factor-new').length === 1,
      'the factor removal'
    );
    clipboard.text = '';
  });
});

describe('Two-factor setup errors', () => {
  async function startSetup() {
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
    await openSection('Security');
    user.click(screen.getByRole('button', { name: 'Set up 2FA' }));
  }

  test('a refused enrolment is announced and setup can be retried', async () => {
    onSupabase('POST', '/auth/v1/factors', () => ({
      status: 422,
      body: {
        code: 'mfa_factor_name_conflict',
        message: 'A factor with this name already exists'
      }
    }));
    await startSetup();
    await waitFor(() => screen.queryByRole('alert'), 'the enrolment error');
    assert.equal(
      screen.getByRole('alert').textContent,
      '2FA setup failed (A factor with this name already exists). Please ensure MFA/TOTP is enabled in your Supabase project settings.'
    );
    assert.ok(screen.getByRole('button', { name: 'Set up 2FA' }));
  });

  test('a wrong verification code is announced and the setup stays open', async () => {
    onSupabase('POST', '/auth/v1/factors/factor-new/verify', () => ({
      status: 400,
      body: {
        code: 'mfa_verification_failed',
        message: 'Invalid TOTP code entered'
      }
    }));
    await startSetup();
    await waitFor(() => mainText().includes('JBSWY3DPEHPK3PXP'), 'the secret');
    user.type(screen.getByLabelText('Verification Code'), '000000');
    user.click(screen.getByRole('button', { name: 'Verify and Enable' }));
    await waitFor(() => screen.queryByRole('alert'), 'the verification error');
    assert.equal(
      screen.getByRole('alert').textContent,
      'Invalid TOTP code entered'
    );
    assert.ok(screen.getByRole('button', { name: 'Verify and Enable' }));
  });
});

describe('Deleting the account', () => {
  async function openDelete(account = testUser) {
    await visit('/settings', signedIn(account));
    user.click(screen.getByRole('tab', { name: 'Account' }));
    await settle(50);
    user.click(screen.getByRole('button', { name: 'Delete Account' }));
    await settle();
    user.type(screen.getByLabelText('Current Password'), 'Correct-Horse-42');
  }

  function confirmDelete() {
    user.click(screen.getByRole('button', { name: 'Confirm' }));
  }

  test('a wrong password is reported and nothing is deleted', async () => {
    onSupabase('POST', '/auth/v1/token', () => ({
      status: 400,
      body: {
        error: 'invalid_grant',
        error_description: 'Invalid login credentials'
      }
    }));
    await openDelete();
    confirmDelete();
    await waitFor(() => screen.queryByRole('alert'), 'the error');
    assert.equal(
      screen.getByRole('alert').textContent,
      'Invalid password. Please try again.'
    );
    assert.equal(callsTo('POST', '/rest/v1/rpc/delete_own_account').length, 0);
  });

  test('the right password deletes the account and clears local data', async () => {
    await openDelete();
    localStorage.setItem('kept-board', 'x');
    confirmDelete();
    await waitFor(
      () => callsTo('POST', '/rest/v1/rpc/delete_own_account').length === 1,
      'the deletion'
    );
    await waitFor(() => !screen.queryByRole('dialog'), 'the dialog to close');
    assert.equal(localStorage.getItem('kept-board'), null);
    assert.deepEqual(callsTo('POST', '/auth/v1/token')[0]!.body, {
      email: testUser.email,
      password: 'Correct-Horse-42'
    });
  });

  test('two-factor accounts must also give a valid code', async () => {
    onSupabase('POST', `/auth/v1/factors/${verifiedFactor.id}/verify`, () => ({
      status: 400,
      body: { msg: 'Invalid TOTP code entered' }
    }));
    await openDelete({ ...testUser, factors: [verifiedFactor] });
    const code = screen.getByLabelText('2FA Verification Code');
    assert.equal(code.getAttribute('maxlength'), '6');
    user.type(code, '123456');
    confirmDelete();
    await waitFor(() => screen.queryByRole('alert'), 'the error');
    assert.equal(screen.getByRole('alert').textContent, 'Invalid MFA code.');
    assert.deepEqual(
      callsTo('POST', `/auth/v1/factors/${verifiedFactor.id}/verify`)[0]!.body,
      {
        challenge_id: 'challenge-1',
        code: '123456'
      }
    );
    assert.equal(callsTo('POST', '/rest/v1/rpc/delete_own_account').length, 0);
  });
});
