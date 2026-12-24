import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { screen, user } from '@tests/support/domEnvironment';
import { signedIn } from '@tests/support/fakeSupabase';

import { path } from './authFlowSetup';

describe('account section', () => {
  for (const [name, target] of [
    ['Add Account', '/auth/sign-up'],
    ['Sign In', '/auth/sign-in']
  ] as const)
    test(`a guest gets to ${target}`, async () => {
      await visit('/settings');
      user.click(screen.getByRole('tab', { name: 'Account' }));
      await settle(50);
      const button = [
        ...document.querySelector('main')!.querySelectorAll('button')
      ].find((entry) => entry.textContent.trim().startsWith(name));
      user.click(button!);
      await waitFor(() => path() === target, target);
      assert.equal(path(), target);
    });

  test('the delete dialog closes without deleting', async () => {
    await visit('/settings', signedIn());
    user.click(screen.getByRole('tab', { name: 'Account' }));
    await settle(50);
    user.click(screen.getByRole('button', { name: /^Delete/ }));
    await waitFor(() => screen.queryByRole('dialog'), 'the dialog');
    user.keyDown(screen.getByRole('dialog'), 'Escape');
    await settle();
    assert.equal(screen.queryByRole('dialog'), null);
    assert.equal(path(), '/settings');
  });
});

describe('password field', () => {
  test('shows and hides what was typed', async () => {
    await visit('/auth/sign-in');
    const type = () => screen.getByLabelText('Password').getAttribute('type');
    assert.equal(type(), 'password');
    user.click(screen.getByRole('button', { name: /^Show/ }));
    await settle();
    assert.equal(type(), 'text');
    user.click(screen.getByRole('button', { name: /^Hide/ }));
    await settle();
    assert.equal(type(), 'password');
  });
});
