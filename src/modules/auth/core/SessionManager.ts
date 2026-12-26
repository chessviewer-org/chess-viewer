import { t } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { isRecord, safeJSONParse } from '@/lib/utils/json';

import {
  decodeUnverifiedJwtPayload,
  sessionFromToken,
  verifiedSession
} from './authUtils';
import type { FetchClient } from './FetchClient';
import { isSealed, seal, unseal } from './sessionVault';
import type {
  AuthStateChangeCallback,
  Factor,
  PostgrestError,
  Session,
  TokenResponse
} from './types';

const STORAGE_KEY = 'sb-chess-viewer-auth-token';
const REFRESH_MARGIN_MS = 60000;
const RECOVERY_TIMEOUT_MS = 3000;
const REFRESH_RETRY_MS = 30000;

function isTemporaryFailure({ status }: PostgrestError): boolean {
  return !status || status === 429 || status >= 500;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

const isFactor = (value: unknown): value is Factor =>
  isRecord(value) &&
  (value['status'] === 'verified' || value['status'] === 'unverified');

function isSession(value: unknown): value is Session {
  if (!isRecord(value)) return false;
  const { access_token, refresh_token, token_type, expires_in, user } = value;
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
    return false;
  const factors = user['factors'];
  return (
    factors === undefined || (Array.isArray(factors) && factors.every(isFactor))
  );
}

function parseStoredSession(raw: string | null): Session | null {
  const session = safeJSONParse<unknown>(raw, null);
  return isSession(session) ? session : null;
}

async function unsealInTime(raw: string): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      unseal(raw),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(t('Session storage did not respond.'))),
          RECOVERY_TIMEOUT_MS
        );
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export class SessionManager {
  readonly recovered: Promise<void>;
  private listeners = new Set<AuthStateChangeCallback>();
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshPending: Promise<void> | null = null;
  private recovering = false;
  private revision: object = {};

  constructor(private fetchClient: FetchClient) {
    if (typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible')
          void this.checkAndRefreshSession();
      });
      window.addEventListener('storage', (event) => {
        if (event.key === null || event.key === STORAGE_KEY)
          void this.receive(event.newValue);
      });
    }
    this.recovered = this.recover();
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

  private async receive(raw: string | null) {
    const revision = (this.revision = {});
    if (!isSealed(raw)) {
      this.adopt(parseStoredSession(raw));
      return;
    }
    const opened = await unseal(raw).catch((error: unknown) => {
      logger.error('Failed to open the session from another tab:', error);
      return null;
    });
    if (revision === this.revision) this.adopt(parseStoredSession(opened));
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
    if (!this.recovering) callback('INITIAL_SESSION', this.current);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private persist(session: Session | null) {
    if (typeof window === 'undefined') return;
    const revision = (this.revision = {});
    if (session) void this.store(JSON.stringify(session), revision);
    else localStorage.removeItem(STORAGE_KEY);
  }

  private async store(text: string, revision: object) {
    try {
      const sealed = await seal(text);
      if (revision !== this.revision) return;
      if (sealed === null) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, sealed);
    } catch (error) {
      logger.error('Failed to store the encrypted session:', error);
      if (revision === this.revision) localStorage.removeItem(STORAGE_KEY);
    }
  }

  private async recover() {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    if (isSealed(stored)) await this.recoverSealed(stored);
    else this.recoverPlain(stored);
  }

  private async recoverSealed(stored: string) {
    const { revision } = this;
    this.recovering = true;
    try {
      const session = parseStoredSession(await unsealInTime(stored));
      if (revision === this.revision) {
        if (session) this.restore(session);
        else localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      logger.error('Failed to open the stored session:', error);
    } finally {
      this.recovering = false;
      this.notify('INITIAL_SESSION', this.current);
    }
  }

  private recoverPlain(stored: string) {
    const session = parseStoredSession(stored);
    if (!session) {
      logger.error('Failed to parse stored session');
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    this.restore(session);
    this.persist(session);
  }

  private restore(session: Session) {
    this.fetchClient.setSession(session);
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
    if (!session) return;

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
      this.refreshIn(delay);
    }
  }

  private refreshIn(delay: number) {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(
      () => void this.checkAndRefreshSession(),
      delay
    );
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

    if (error && isTemporaryFailure(error)) {
      logger.warn('Token refresh postponed', error);
      this.refreshIn(REFRESH_RETRY_MS);
      return;
    }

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
