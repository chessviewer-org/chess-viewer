import { safeJSONParse } from '@chessviewer-org/chess-viewer';

import type {
  AuthError,
  PostgrestError,
  Session,
  TokenResponse
} from './types';

interface JwtPayload {
  exp?: number;
  aal?: 'aal1' | 'aal2';
  amr?: Array<{ method: string; timestamp: number }>;
}

export function toAuthError(error: PostgrestError | null): AuthError | null {
  if (!error) return null;
  const name =
    error.status === 401 || error.status === 403
      ? 'AuthApiError'
      : 'AuthUnknownError';
  return {
    name,
    message: error.message,
    ...(error.status !== undefined ? { status: error.status } : {})
  };
}

function decodeBase64Url(segment: string): string | null {
  try {
    const binary = atob(segment.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function isJwtPayload(value: unknown): value is JwtPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { exp, aal, amr } = value as Record<string, unknown>;
  return (
    (exp === undefined || (typeof exp === 'number' && Number.isFinite(exp))) &&
    (aal === undefined || aal === 'aal1' || aal === 'aal2') &&
    (amr === undefined || Array.isArray(amr))
  );
}

export function decodeUnverifiedJwtPayload(
  accessToken: string | undefined
): JwtPayload | null {
  const segment = accessToken?.split('.')[1];
  if (!segment) return null;
  const decoded = decodeBase64Url(segment);
  if (decoded === null) return null;
  const payload = safeJSONParse<unknown>(decoded, null);
  return isJwtPayload(payload) ? payload : null;
}

export function sessionFromToken(data: TokenResponse): Session {
  return {
    access_token: data.access_token,
    token_type: data.token_type,
    expires_in: data.expires_in,
    refresh_token: data.refresh_token,
    user: data.user
  };
}

export function isMfaPending(session: Session | null): boolean {
  if (!session || session.mfa_recovery === true) return false;
  if (decodeUnverifiedJwtPayload(session.access_token)?.aal === 'aal2')
    return false;
  return (session.user.factors ?? []).some(
    (factor) => factor.status === 'verified'
  );
}

export function verifiedSession(session: Session | null): Session | null {
  return isMfaPending(session) ? null : session;
}
