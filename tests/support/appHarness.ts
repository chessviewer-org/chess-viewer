import { createElement as h } from 'react';

import { AppShell } from '@/app/AppShell';
import { preloadPage } from '@/app/routes/pages';
import {
  accountOwner,
  setAccountOwner
} from '@/modules/auth/core/accountOwner';
import { AuthProvider } from '@/modules/auth/core/AuthProvider';
import {
  AuthContext,
  type AuthContextValue
} from '@/modules/auth/core/context';
import { DEFAULT_PROFILE } from '@/modules/auth/profile/profile';

import { render, visitPath } from './domEnvironment';
import { installFakeIndexedDb } from './fakeIndexedDb';

export const database = installFakeIndexedDb();

export async function resetBrowser() {
  await settle(30);
  localStorage.clear();
  sessionStorage.clear();
  database.clear();
  const owner = accountOwner();
  setAccountOwner(owner === null ? '' : null);
  setAccountOwner(owner);
}

export const signedOut: AuthContextValue = {
  session: null,
  user: null,
  isLoading: false,
  isAuthenticated: false,
  profile: DEFAULT_PROFILE,
  signOut: () => Promise.resolve(),
  setDisplayName: () => Promise.resolve(),
  refreshProfile: () => {}
};

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function settle(ms = 20) {
  await pause(ms);
  for (let turn = 0; turn < 4; turn++) await pause(0);
}

const MIN_PROBES = 25;

export async function waitFor<T>(
  probe: () => T | null | undefined | false,
  description: string,
  timeoutMs = 2000
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (let probes = 1; ; probes++) {
    const found = probe();
    if (found) return found;
    if (probes >= MIN_PROBES && Date.now() > deadline)
      throw new Error(`Timed out waiting for ${description}.`);
    await settle(10);
  }
}

export async function visit(
  path: string,
  auth: AuthContextValue | 'live' = signedOut
) {
  visitPath(path);
  await preloadPage(path.split(/[?#]/)[0]!);
  const app = h(AppShell, null);
  const view = render(
    auth === 'live'
      ? h(AuthProvider, null, app)
      : h(AuthContext.Provider, { value: auth }, app)
  );
  await settle();
  return view;
}
