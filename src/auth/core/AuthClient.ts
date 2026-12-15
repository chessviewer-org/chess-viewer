import { sessionFromToken, toAuthError, verifiedSession } from './authUtils';
import { FetchClient } from './FetchClient';
import { createMfaApi } from './mfa';
import { SessionManager } from './SessionManager';
import type {
  AuthError,
  AuthResponse,
  AuthStateChangeCallback,
  JsonObject,
  Session,
  SessionResponse,
  SignUpResponse,
  TokenResponse,
  User,
  UserResponse
} from './types';

const noAuth = () => ({ user: null, session: null });

export class AuthClient {
  private sessions: SessionManager;
  public mfa: ReturnType<typeof createMfaApi>;

  constructor(private fetchClient: FetchClient) {
    this.sessions = new SessionManager(fetchClient);
    this.mfa = createMfaApi({
      fetchClient,
      sessions: this.sessions,
      getUser: () => this.getUser()
    });
  }

  get recovered(): Promise<void> {
    return this.sessions.recovered;
  }

  onAuthStateChange(callback: AuthStateChangeCallback) {
    const unsubscribe = this.sessions.subscribe(callback);
    return { data: { subscription: { unsubscribe } } };
  }

  async getSession(): Promise<SessionResponse> {
    await this.recovered;
    return { data: { session: this.sessions.current }, error: null };
  }

  getVerifiedSession(): Session | null {
    return verifiedSession(this.sessions.current);
  }

  async getUser(): Promise<UserResponse> {
    if (!this.sessions.current?.access_token)
      return {
        data: { user: null },
        error: {
          name: 'AuthSessionMissingError',
          message: 'Auth session missing!'
        }
      };

    const { data, error } = await this.fetchClient.get<User>('/auth/v1/user');
    if (error) return { data: { user: null }, error: toAuthError(error) };
    return { data: { user: data }, error: null };
  }

  async signUp(credentials: {
    email: string;
    password?: string;
    options?: { data?: JsonObject; emailRedirectTo?: string };
  }): Promise<AuthResponse> {
    const { data, error } = await this.fetchClient.post<SignUpResponse>(
      '/auth/v1/signup',
      credentials
    );
    if (error) return { data: noAuth(), error: toAuthError(error) };

    const session = data?.session ?? null;
    const user = data?.user ?? data ?? null;
    if (session) this.sessions.update(session, 'SIGNED_IN');
    return { data: { user, session }, error: null };
  }

  async signInWithPassword(credentials: {
    email: string;
    password?: string;
  }): Promise<AuthResponse> {
    const result = await this.requestPasswordSession(credentials);
    if (result.data.session) {
      this.sessions.update(result.data.session, 'SIGNED_IN');
    }
    return result;
  }

  confirmPassword(credentials: {
    email: string;
    password: string;
  }): Promise<AuthResponse> {
    return this.requestPasswordSession(credentials);
  }

  private async requestPasswordSession(credentials: {
    email: string;
    password?: string;
  }): Promise<AuthResponse> {
    const { data, error } = await this.fetchClient.post<TokenResponse>(
      '/auth/v1/token?grant_type=password',
      credentials
    );
    if (error || !data) return { data: noAuth(), error: toAuthError(error) };

    const session = sessionFromToken(data);
    return { data: { user: session.user, session }, error: null };
  }

  async establishRecoverySession(tokens: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    token_type: string;
  }): Promise<{ error: AuthError | null }> {
    const probe = new FetchClient(
      this.fetchClient.url,
      this.fetchClient.anonKey
    );
    probe.setSession({
      ...tokens,
      user: { id: '', created_at: '', app_metadata: {}, user_metadata: {} }
    });
    const { data, error } = await probe.get<User>('/auth/v1/user');
    if (error || !data)
      return {
        error: toAuthError(error) ?? {
          name: 'AuthSessionMissingError',
          message: 'Auth session missing!'
        }
      };

    this.sessions.update({ ...tokens, user: data }, 'PASSWORD_RECOVERY');
    return { error: null };
  }

  async signOut(options?: {
    scope?: string;
  }): Promise<{ error: AuthError | null }> {
    if (this.sessions.current?.access_token) {
      const scope = options?.scope === 'global' ? 'global' : 'local';
      const { error } = await this.fetchClient.post(
        `/auth/v1/logout?scope=${scope}`
      );
      if (error && scope === 'global') return { error: toAuthError(error) };
    }
    this.sessions.update(null, 'SIGNED_OUT');
    return { error: null };
  }

  async resetPasswordForEmail(
    email: string,
    options?: { redirectTo?: string }
  ): Promise<{ data: unknown; error: AuthError | null }> {
    const query = options?.redirectTo
      ? `?${new URLSearchParams({ redirect_to: options.redirectTo })}`
      : '';
    const { data, error } = await this.fetchClient.post(
      `/auth/v1/recover${query}`,
      { email, gotrue_meta_security: {} }
    );
    return { data, error: toAuthError(error) };
  }

  async updateUser(attributes: {
    email?: string;
    password?: string;
    data?: JsonObject;
  }): Promise<UserResponse> {
    const { data, error } = await this.fetchClient.put<User>(
      '/auth/v1/user',
      attributes
    );
    if (error) return { data: { user: null }, error: toAuthError(error) };

    const session = this.sessions.current;
    if (session && data)
      this.sessions.update({ ...session, user: data }, 'USER_UPDATED');
    return { data: { user: data }, error: null };
  }
}
