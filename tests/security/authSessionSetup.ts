import { afterEach, mock } from 'node:test';

import { AuthClient } from '@/modules/auth/core/AuthClient';
import { FetchClient } from '@/modules/auth/core/FetchClient';
import { type Session } from '@/modules/auth/core/Supabase';

import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

interface Factor {
  id: string;
  created_at: string;
  updated_at: string;
  status: 'verified' | 'unverified';
  factor_type: string;
}

export interface RecoveryFragment {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export interface FragmentModule {
  parseRecoveryFragment: (hash: string) => RecoveryFragment | null;
}

export interface RoutesModule {
  PRERENDERED_ROUTES: string[];
}

export interface IpGateModule {
  constantTimeEqual: (a: string, b: string) => boolean;
}

interface RecoveryAuth {
  establishRecoverySession: (
    session: RecoveryFragment
  ) => Promise<{ error: { name: string; status?: number } | null }>;
  confirmPassword: (credentials: {
    email: string;
    password: string;
  }) => Promise<{
    data: { user: { id: string } | null; session: Session | null };
    error: { message: string } | null;
  }>;
  getVerifiedSession: () => Session | null;
  mfa: { completeRecovery: () => void };
}

export const FRAGMENT_MODULE = '@/views/auth/utils/authUtils';

export const ROUTES_MODULE = '@scripts/prerendered-routes.mjs';

export const IP_GATE_MODULE = '@functions/_shared/ipGate.ts';

export const STORAGE_KEY = 'sb-chess-viewer-auth-token';

export const jwt = (payload: object) =>
  `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;

export const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;

export function factor(status: Factor['status']): Factor {
  return {
    id: `factor-${status}`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    status,
    factor_type: 'totp'
  };
}

interface SessionOptions {
  aal?: 'aal1' | 'aal2';
  factors?: Factor[];
  recovery?: boolean;
  tag?: string;
  exp?: number;
}

export function makeSession(
  userId: string,
  options: SessionOptions = {}
): Session {
  const {
    aal = 'aal1',
    factors = [],
    recovery = false,
    tag = 'one',
    exp = inOneHour()
  } = options;
  const base = {
    access_token: jwt({ exp, aal, tag }),
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: `refresh-${userId}-${tag}`,
    user: {
      id: userId,
      created_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
      factors
    }
  };
  return recovery ? { ...base, mfa_recovery: true } : base;
}

type Call = [string, Session | null];

interface Fixture {
  auth: AuthClient;
  client: FetchClient;
  window: EventTarget;
  storage: Storage;
  calls: Call[];
  initialCalls: Call[];
  requests: Array<{
    url: string;
    method: string | undefined;
    headers: Record<string, string>;
    body: string | null;
  }>;
  respond: (handler: (url: string) => Response | Promise<Response>) => void;
}

let active: AuthClient | null = null;

export function fixture(initial: Session | null, stored?: string): Fixture {
  stubGlobal(
    'document',
    Object.assign(new EventTarget(), { visibilityState: 'visible' })
  );
  const window = stubGlobal('window', new EventTarget());
  const storage = stubGlobal('localStorage', memoryStorage());
  if (stored !== undefined) storage.setItem(STORAGE_KEY, stored);
  const client = new FetchClient('https://auth.test', 'test-key');
  const requests: Fixture['requests'] = [];
  let handler: (url: string) => Response | Promise<Response> = () =>
    new Response(null, { status: 204 });
  mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    requests.push({
      url,
      method: init.method,
      headers: init.headers as Record<string, string>,
      body: typeof init.body === 'string' ? init.body : null
    });
    return handler(url);
  });
  const auth = new AuthClient(client);
  active = auth;
  if (initial) client.setSession(initial);
  const calls: Call[] = [];
  auth.onAuthStateChange((event, session) => {
    calls.push([event, session]);
  });
  const initialCalls = [...calls];
  calls.length = 0;
  return {
    auth,
    client,
    window,
    storage,
    calls,
    initialCalls,
    requests,
    respond: (next) => {
      handler = next;
    }
  };
}

export function emitStorage(
  target: EventTarget,
  key: string | null,
  newValue: string | null
): void {
  target.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }));
}

export const asRecovery = (auth: AuthClient) => auth as unknown as RecoveryAuth;

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

afterEach(async () => {
  await active?.signOut();
  active = null;
  mock.restoreAll();
  restoreStubs();
});
