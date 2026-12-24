import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  signedIn,
  testUser
} from '@tests/support/fakeSupabase';

import { mainText, PASSWORD, path } from './authFlowSetup';

describe('sign-up form', () => {
  const submit = async (email: string, password: string, confirm: string) => {
    user.type(screen.getByLabelText('Email'), email);
    user.type(screen.getByLabelText('Password'), password);
    user.type(screen.getByLabelText(/^Confirm/), confirm);
    user.click(
      screen.getAllByRole('button', { name: /Create|Sign Up/i }).at(-1)!
    );
    await settle();
  };

  test('names every problem and sends nothing', async () => {
    await visit('/auth/sign-up', 'live');
    await submit('nobody', '', 'x');
    assert.match(mainText(), /Password is required\./);
    assert.match(mainText(), /Passwords do not match\./);
    await submit(testUser.email!, 'short', 'short');
    assert.match(mainText(), /Password must be at least \d+ characters\./);
    assert.doesNotMatch(
      mainText(),
      /Passwords do not match\.|Password is required\./
    );
    assert.deepEqual(callsTo('POST', '/auth/v1/signup'), []);
    await submit(testUser.email!, PASSWORD, PASSWORD);
    assert.equal(callsTo('POST', '/auth/v1/signup').length, 1);
  });
});

describe('account details', () => {
  async function openAccount() {
    await visit('/settings', signedIn());
    user.click(screen.getByRole('tab', { name: 'Account' }));
    await settle(50);
  }

  async function editName(value: string) {
    user.click(screen.getByRole('button', { name: 'Edit display name' }));
    await settle();
    const input = screen.getByLabelText('Display name');
    user.type(input, value);
    return input;
  }
  const isEditing = () =>
    screen.queryByRole('button', { name: 'Save display name' }) !== null;

  test('Escape and Cancel drop a new name, an unchanged one just closes', async () => {
    await openAccount();
    user.keyDown(await editName('Someone'), 'Escape');
    await settle();
    assert.equal(path(), '/settings');
    assert.equal(isEditing(), false);
    await editName('Someone');
    user.click(
      screen.getByRole('button', { name: 'Cancel editing display name' })
    );
    await settle();
    assert.equal(isEditing(), false);
    user.keyDown(await editName('Ada Player'), 'Enter');
    await settle();
    assert.equal(isEditing(), false);
    assert.match(mainText(), /Ada Player/);
    assert.doesNotMatch(mainText(), /Someone/);
  });

  test('a refused email change is announced and the address stays', async (t) => {
    const warning = t.mock.method(console, 'warn', () => {});
    await openAccount();
    onSupabase('PUT', '/auth/v1/user', () => ({ status: 500, body: {} }));
    const input = () => screen.getByLabelText(/^Email Address/);
    user.type(input(), 'broken');
    user.keyDown(input(), 'Enter');
    await settle();
    assert.equal(screen.queryByRole('dialog'), null);
    user.type(input(), 'new@chessviewer.test');
    user.keyDown(input(), 'Enter');
    await waitFor(() => screen.queryByRole('dialog'), 'the alert');
    assert.match(
      screen.getByRole('dialog').textContent,
      /^Could not update email/
    );
    assert.equal(input().value, testUser.email);
    assert.equal(warning.mock.callCount(), 1);
  });
});
