import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import { TwoFactor } from '@/modules/auth/mfa/components/TwoFactor';
import { useMfa } from '@/modules/auth/mfa/hooks/useMfa';
import { SecurityOverview } from '@/views/settings/components/SecurityOverview';

import { mfaBackend, settle } from '@tests/support/appDataFixtures';
import { actAsync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import {
  captureConsole,
  restoreStubs,
  stubProperty
} from '@tests/support/globals';

function Panel() {
  const mfa = useMfa();
  return h(
    'div',
    null,
    h(SecurityOverview, { status: mfa.status, lastSignInAt: null }),
    h(TwoFactor, { mfa })
  );
}

const phone = { id: 'v1', status: 'verified', factor_type: 'totp' };
const text = () => document.body.textContent;
const press = async (name: string) => {
  user.click(screen.getByRole('button', { name }));
  await actAsync(settle);
};

async function open() {
  render(h(Panel, null));
  assert.match(text(), /Checking…/);
  await actAsync(settle);
}

describe('two-factor in the settings', () => {
  afterEach(() => {
    cleanup();
    restoreStubs();
  });

  test('a failed check does not claim it is off and can be repeated', async (t) => {
    const log = captureConsole(t, 'error');
    mfaBackend({ factors: [phone] });
    const listed = supabase.auth.mfa.listFactors;
    stubProperty(supabase.auth.mfa, 'listFactors', () =>
      Promise.reject(new Error('offline'))
    );
    await open();
    assert.match(text(), /Could not check/);
    assert.equal(
      screen.getByRole('alert').textContent,
      'We could not check whether two-factor sign-in is on.'
    );
    assert.equal(screen.queryByRole('button', { name: 'Set up 2FA' }), null);
    await press('Try again');
    assert.ok(screen.getByRole('button', { name: 'Try again' }));
    assert.equal(log().length, 2);
    stubProperty(supabase.auth.mfa, 'listFactors', listed);
    await press('Try again');
    assert.equal(screen.queryByRole('alert'), null);
    assert.ok(screen.getByRole('button', { name: 'Disable 2FA' }));
  });

  test('says why turning it off failed and keeps it on', async () => {
    mfaBackend({ factors: [phone] });
    stubProperty(supabase.auth.mfa, 'unenroll', () =>
      Promise.resolve({ error: { message: 'cannot remove' } })
    );
    await open();
    await press('Disable 2FA');
    assert.equal(screen.getByRole('alert').textContent, 'cannot remove');
    assert.ok(screen.getByRole('button', { name: 'Disable 2FA' }));
  });

  test('turning it off offers to set it up again', async () => {
    mfaBackend({ factors: [phone] });
    await open();
    await press('Disable 2FA');
    assert.equal(screen.queryByRole('alert'), null);
    assert.equal(screen.queryByRole('button', { name: 'Disable 2FA' }), null);
    assert.ok(screen.getByRole('button', { name: 'Set up 2FA' }));
    assert.match(text(), /Not enabled/);
  });
});
