import type { AuthContextValue } from '@/modules/auth/core/context';
import type { Factor, Session, User } from '@/modules/auth/core/types';

import { remoteOrigins } from './domEnvironment';

export const SUPABASE_ORIGIN = 'https://test.supabase.co';

export interface SupabaseCall {
  method: string;
  path: string;
  search: string;
  body: unknown;
}

type Reply = (call: SupabaseCall) => { status?: number; body?: unknown };

export const supabaseCalls: SupabaseCall[] = [];
const overrides = new Map<string, Reply>();

export const testUser: User = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'player@chessviewer.test',
  created_at: '2026-01-10T09:00:00.000Z',
  last_sign_in_at: '2026-12-18T08:30:00.000Z',
  app_metadata: { provider: 'email' },
  user_metadata: {},
  identities: [],
  factors: []
};

export const verifiedFactor: Factor = {
  id: 'factor-1',
  created_at: '2026-02-01T10:00:00.000Z',
  updated_at: '2026-02-01T10:00:00.000Z',
  status: 'verified',
  friendly_name: 'Phone',
  factor_type: 'totp'
};

export const RECOVERY_CODES = ['AAAA-1111', 'BBBB-2222', 'CCCC-3333'];

let currentUser: User = testUser;

function encodePart(value: object) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function accessToken(user: User, expiresAt: number) {
  return [
    encodePart({ alg: 'HS256', typ: 'JWT' }),
    encodePart({
      sub: user.id,
      email: user.email,
      aal: 'aal1',
      exp: expiresAt
    }),
    'signature'
  ].join('.');
}

export function testSession(user: User = currentUser): Session {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: accessToken(user, expiresAt),
    refresh_token: 'test-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    user
  };
}

export function signedIn(user: User = testUser): AuthContextValue {
  currentUser = user;
  return {
    session: testSession(user),
    user,
    isLoading: false,
    isAuthenticated: true,
    profile: { displayName: 'Ada Player' },
    signOut: () => Promise.resolve(),
    setDisplayName: () => Promise.resolve(),
    refreshProfile: () => {}
  };
}

export function onSupabase(method: string, path: string, reply: Reply) {
  overrides.set(`${method} ${path}`, reply);
}

export function resetSupabase() {
  supabaseCalls.splice(0);
  overrides.clear();
  currentUser = testUser;
}

export function callsTo(method: string, path: string) {
  return supabaseCalls.filter(
    (call) => call.method === method && call.path === path
  );
}

const DEFAULTS: Record<string, Reply> = {
  'POST /auth/v1/token': () => ({ body: testSession() }),
  'POST /auth/v1/signup': ({ body }) => ({
    body: { ...currentUser, email: (body as { email: string }).email }
  }),
  'GET /auth/v1/user': () => ({ body: currentUser }),
  'PUT /auth/v1/user': ({ body }) => {
    currentUser = { ...currentUser, ...(body as Partial<User>) };
    return { body: currentUser };
  },
  'POST /auth/v1/recover': () => ({ body: {} }),
  'POST /auth/v1/logout': () => ({ status: 204 }),
  'POST /auth/v1/factors': () => {
    currentUser = {
      ...currentUser,
      factors: [
        ...(currentUser.factors ?? []),
        { ...verifiedFactor, id: 'factor-new', status: 'unverified' }
      ]
    };
    return {
      body: {
        id: 'factor-new',
        type: 'totp',
        totp: {
          qr_code:
            'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"/>',
          secret: 'JBSWY3DPEHPK3PXP',
          uri: 'otpauth://totp/ChessViewer:player@chessviewer.test?secret=JBSWY3DPEHPK3PXP'
        }
      }
    };
  },
  'POST /rest/v1/rpc/delete_own_account': () => ({ body: null }),
  'POST /rest/v1/rpc/generate_recovery_codes': () => ({
    body: RECOVERY_CODES
  }),
  'GET /rest/v1/profiles': () => ({
    body: [{ id: currentUser.id, display_name: 'Ada Player' }]
  }),
  'POST /rest/v1/profiles': () => ({ status: 201, body: null }),
  'POST /rest/v1/rpc/pull_history_cards': () => ({ body: [] }),
  'POST /rest/v1/rpc/push_history_cards': () => ({ body: [] }),
  'GET /rest/v1/security_events': () => ({ body: [] }),
  'GET /rest/v1/user_data': () => ({ body: [] })
};

function factorRoute(method: string, path: string): Reply | undefined {
  const match = /^\/auth\/v1\/factors\/([^/]+)(\/challenge|\/verify)?$/.exec(
    path
  );
  if (!match) return undefined;
  if (method === 'DELETE') return () => ({ body: { id: match[1] } });
  if (match[2] === '/challenge')
    return () => ({ body: { id: 'challenge-1', expires_at: 0 } });
  if (match[2] === '/verify')
    return () => {
      currentUser = {
        ...currentUser,
        factors: (currentUser.factors ?? []).map((factor) =>
          factor.id === match[1] ? { ...factor, status: 'verified' } : factor
        )
      };
      return { body: testSession() };
    };
  return undefined;
}

remoteOrigins.set(SUPABASE_ORIGIN, async (request) => {
  const url = new URL(request.url);
  const text = await request.text();
  const call: SupabaseCall = {
    method: request.method,
    path: url.pathname,
    search: url.search,
    body: text ? (JSON.parse(text) as unknown) : null
  };
  supabaseCalls.push(call);
  const key = `${call.method} ${call.path}`;
  const reply =
    overrides.get(key) ?? DEFAULTS[key] ?? factorRoute(call.method, call.path);
  if (!reply)
    return Response.json({ message: `Unhandled ${key}` }, { status: 404 });
  const { status = 200, body } = reply(call);
  return status === 204
    ? new Response(null, { status })
    : Response.json(body ?? null, { status });
});
