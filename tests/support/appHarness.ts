import { createElement as h } from 'react';

import { AppShell } from '@/app/AppShell';
import { preloadPage } from '@/app/routes/pages';
import { AuthProvider } from '@/modules/auth/core/AuthProvider';
import {
  AuthContext,
  type AuthContextValue
} from '@/modules/auth/core/context';
import { DEFAULT_PROFILE } from '@/modules/auth/profile/profile';
import {
  historyOwner,
  setHistoryOwner
} from '@/modules/history/store/historyOwner';

import { render, visitPath } from './domEnvironment';
import { installFakeIndexedDb } from './fakeIndexedDb';

const database = installFakeIndexedDb();

export async function resetBrowser() {
  await settle(30);
  localStorage.clear();
  sessionStorage.clear();
  database.clear();
  const owner = historyOwner();
  setHistoryOwner(owner === null ? '' : null);
  setHistoryOwner(owner);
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

export function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitFor<T>(
  probe: () => T | null | undefined | false,
  description: string,
  timeoutMs = 2000
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const found = probe();
    if (found) return found;
    if (Date.now() > deadline)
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
