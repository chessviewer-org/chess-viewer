import { afterEach, beforeEach } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';

import { resetBrowser, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import {
  resetSupabase,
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

export const PASSWORD = 'Correct-Horse-42';

export const twoFactorUser = { ...testUser, factors: [verifiedFactor] };

export function mainText() {
  return document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');
}

export function path() {
  return window.location.pathname;
}

export async function signIn(password = PASSWORD) {
  await visit('/auth/sign-in', 'live');
  user.type(screen.getByLabelText('Email'), ` ${testUser.email!} `);
  user.type(screen.getByLabelText('Password'), password);
  user.click(screen.getAllByRole('button', { name: 'Sign In' }).at(-1)!);
}
