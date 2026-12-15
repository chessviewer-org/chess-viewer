import { isRecord, safeJSONParse } from '@chessviewer-org/chess-viewer';

import { logger } from '@/shared/utils/logger';

import {
  decodeUnverifiedJwtPayload,
  sessionFromToken,
  verifiedSession
} from './authUtils';
import type { FetchClient } from './FetchClient';
import type { AuthStateChangeCallback, Session, TokenResponse } from './types';

const STORAGE_KEY = 'sb-chess-vision-auth-token';
const REFRESH_MARGIN_MS = 60000;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseStoredSession(raw: string | null): Session | null {
  const session = safeJSONParse<unknown>(raw, null);
  if (!isRecord(session)) return null;

  const { access_token, refresh_token, token_type, expires_in, user } = session;
  if (
    !isNonEmptyString(access_token) ||
    !isNonEmptyString(refresh_token) ||
    !isNonEmptyString(token_type) ||
    typeof expires_in !== 'number' ||
    !Number.isFinite(expires_in) ||
    expires_in < 0 ||
    !isRecord(user) ||
    !isNonEmptyString(user['id'])
  )
    return null;

  const factors = user['factors'];
  if (
    factors !== undefined &&
    (!Array.isArray(factors) ||
      !factors.every(
        (factor) =>
          isRecord(factor) &&
          (factor['status'] === 'verified' || factor['status'] === 'unverified')
      ))
  )
    return null;

  return session as unknown as Session;
}

export class SessionManager {
  private listeners = new Set<AuthStateChangeCallback>();
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshPending: Promise<void> | null = null;

  constructor(private fetchClient: FetchClient) {
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible')
          void this.checkAndRefreshSession();
      });
      window.addEventListener('storage', (event) => {
        if (event.key === null || event.key === STORAGE_KEY)
          this.adopt(parseStoredSession(event.newValue));
      });
    }
    this.recover();
  }

  get current(): Session | null {
    return this.fetchClient.getSession();
  }

  update(session: Session | null, event: string) {
    this.fetchClient.setSession(session);
    this.persist(session);
    this.scheduleRefresh(session);
    this.notify(event, session);
  }

  private adopt(incoming: Session | null) {
    const previousId = verifiedSession(this.current)?.user.id ?? null;
    this.fetchClient.setSession(incoming);
    this.scheduleRefresh(incoming);
    const nextId = verifiedSession(incoming)?.user.id ?? null;
    if (nextId !== previousId)
      this.notify(nextId ? 'SIGNED_IN' : 'SIGNED_OUT', incoming);
  }

  subscribe(callback: AuthStateChangeCallback) {
    this.listeners.add(callback);
    callback('INITIAL_SESSION', this.current);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private persist(session: Session | null) {
    if (typeof window === 'undefined') return;
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  }

  private recover() {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;

    const session = parseStoredSession(stored);
    if (!session) {
      logger.error('Failed to parse stored session');
      return;
    }

    this.fetchClient.setSession(session);
    this.notify('INITIAL_SESSION', session);
    this.scheduleRefresh(session);
    void this.checkAndRefreshSession();
  }

  private notify(event: string, session: Session | null) {
    this.listeners.forEach((fn) => {
      try {
        fn(event, session);
      } catch (e) {
        logger.error('Auth listener error:', e);
      }
    });
  }

  private scheduleRefresh(session: Session | null) {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (!session?.access_token || !session?.refresh_token) return;

    const payload = decodeUnverifiedJwtPayload(session.access_token);
    if (!payload) {
      logger.warn(
        'startAutoRefresh: could not decode token, no refresh scheduled'
      );
      return;
    }
    if (payload.exp) {
      const delay = Math.max(
        0,
        payload.exp * 1000 - Date.now() - REFRESH_MARGIN_MS
      );
      this.refreshTimer = setTimeout(
        () => void this.checkAndRefreshSession(),
        delay
      );
    }
  }

  private checkAndRefreshSession(): Promise<void> {
    if (this.refreshPending) return this.refreshPending;
    const pending = this.refresh().finally(() => {
      if (this.refreshPending === pending) this.refreshPending = null;
    });
    this.refreshPending = pending;
    return pending;
  }

  private async refresh() {
    const session = this.current;
    if (!session?.refresh_token) return;

    const payload = decodeUnverifiedJwtPayload(session.access_token);
    if (payload?.exp && payload.exp * 1000 - Date.now() > REFRESH_MARGIN_MS) {
      this.scheduleRefresh(session);
      return;
    }

    const { data, error } = await this.fetchClient.post<TokenResponse>(
      '/auth/v1/token?grant_type=refresh_token',
      { refresh_token: session.refresh_token }
    );

    if (this.current !== session) return;

    if (error || !data?.access_token) {
      logger.warn('Token refresh failed', error);
      this.update(null, 'SIGNED_OUT');
      return;
    }

    const refreshed = sessionFromToken(data);
    this.update(
      session.mfa_recovery ? { ...refreshed, mfa_recovery: true } : refreshed,
      'TOKEN_REFRESHED'
    );
  }
}
