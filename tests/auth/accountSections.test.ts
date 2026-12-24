import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import {
  AuthContext,
  type AuthContextValue
} from '@/modules/auth/core/context';
import { ModalProvider } from '@/ui/Modal/ModalProvider';
import { AccountSection } from '@/views/settings/components/AccountSection';
import { SecuritySection } from '@/views/settings/components/SecuritySection';

import { mfaBackend } from '@tests/support/appDataFixtures';
import { settle, signedOut } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import {
  cleanup,
  render,
  screen,
  user,
  visitPath
} from '@tests/support/domEnvironment';
import { signedIn, testUser } from '@tests/support/fakeSupabase';

import './authFlowSetup';

beforeEach(() => visitPath('/settings'));
afterEach(cleanup);

const open = async (
  Section: typeof AccountSection,
  auth: AuthContextValue = signedOut
) => {
  render(
    h(
      AuthContext.Provider,
      { value: auth },
      h(ModalProvider, null, h(Section, null))
    )
  );
  await actAsync(settle);
};
const text = () => document.body.textContent;
const labelled = (label: string) =>
  [...document.querySelectorAll('label')].some(
    ({ textContent }) => textContent === label
  );
const button = (name: string) => screen.getByRole('button', { name });

describe('the account settings', () => {
  const format = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  const account = (changes: object) => ({ ...testUser, ...changes });

  test('a guest is offered an account and nothing that needs one', async () => {
    await open(AccountSection);
    assert.equal(labelled('Email Address'), false);
    assert.equal(document.querySelectorAll('.cloudPanel').length, 1);
    user.click(button('Sign In'));
    assert.equal(location.pathname, '/auth/sign-in');
    user.click(button('Add Account & Sync Now'));
    assert.equal(location.pathname, '/auth/sign-up');
  });

  test('a member sees the provider and both dates in words', async () => {
    const created = '2026-01-02T03:04:00Z';
    const seen = '2026-12-24T10:11:00Z';
    await open(
      AccountSection,
      signedIn(
        account({
          created_at: created,
          last_sign_in_at: seen,
          app_metadata: { provider: 'email' }
        })
      )
    );
    assert.equal(document.querySelectorAll('.cloudPanel').length, 0);
    for (const shown of [format(created), format(seen), 'Email'])
      assert.ok(text().includes(shown), shown);
    assert.equal(labelled('Email Address'), true);
  });

  test('unusable details are left out', async () => {
    await open(
      AccountSection,
      signedIn(
        account({
          created_at: 'never',
          last_sign_in_at: undefined,
          app_metadata: { provider: '' }
        })
      )
    );
    for (const label of ['Sign-in method', 'Member since', 'Last sign-in'])
      assert.equal(text().includes(label), false, label);
  });

  test('the account is deleted only through its dialog', async () => {
    await open(AccountSection, signedIn(testUser));
    assert.equal(screen.queryByRole('dialog'), null);
    user.click(button('Delete Account'));
    assert.ok(screen.getByRole('dialog'));
    user.click(button('Cancel'));
    assert.equal(screen.queryByRole('dialog'), null);
  });
});

describe('the security settings', () => {
  test('a guest is asked to sign in', async () => {
    await open(SecuritySection);
    assert.equal(document.querySelectorAll('.signedOut').length, 1);
    assert.equal(labelled('New password'), false);
  });

  test('a member sees every part', async () => {
    mfaBackend({ factors: [] });
    await open(SecuritySection, signedIn(testUser));
    assert.equal(document.querySelectorAll('.signedOut').length, 0);
    assert.deepEqual(
      [...document.querySelectorAll('.cardTitle')].map(
        ({ textContent }) => textContent
      ),
      [
        'Two-factor authentication',
        'Password',
        'Active sessions',
        'Recent activity'
      ]
    );
  });
});
