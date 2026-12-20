import {
  decodeUnverifiedJwtPayload,
  sessionFromToken,
  toAuthError
} from './authUtils';
import type { FetchClient } from './FetchClient';
import type { SessionManager } from './SessionManager';
import type {
  AuthMFAChallengeResponse,
  AuthMFAEnrollResponse,
  AuthMFAGetAuthenticatorAssuranceLevelResponse,
  AuthMFAListFactorsResponse,
  AuthMFAUnenrollResponse,
  AuthMFAVerifyResponse,
  TokenResponse,
  UserResponse
} from './types';

interface MfaDeps {
  fetchClient: FetchClient;
  sessions: SessionManager;
  getUser: () => Promise<UserResponse>;
}

export function createMfaApi({ fetchClient, sessions, getUser }: MfaDeps) {
  return {
    async listFactors(): Promise<AuthMFAListFactorsResponse> {
      const { data, error } = await getUser();
      if (error) return { data: null, error };
      const all = data.user?.factors ?? [];
      const totp = all.filter(
        (f) => f.factor_type === 'totp' && f.status === 'verified'
      );
      return { data: { all, totp }, error: null };
    },

    async challenge(params: {
      factorId: string;
    }): Promise<AuthMFAChallengeResponse> {
      const { data, error } = await fetchClient.post<
        AuthMFAChallengeResponse['data']
      >(`/auth/v1/factors/${params.factorId}/challenge`);
      return { data, error: toAuthError(error) };
    },

    async verify(params: {
      factorId: string;
      challengeId: string;
      code: string;
    }): Promise<AuthMFAVerifyResponse> {
      const { data, error } = await fetchClient.post<TokenResponse>(
        `/auth/v1/factors/${params.factorId}/verify`,
        { challenge_id: params.challengeId, code: params.code }
      );
      if (!error && data?.access_token)
        sessions.update(sessionFromToken(data), 'MFA_CHALLENGE_VERIFIED');
      return { data, error: toAuthError(error) };
    },

    completeRecovery(): void {
      const session = sessions.current;
      if (session)
        sessions.update(
          { ...session, mfa_recovery: true },
          'MFA_CHALLENGE_VERIFIED'
        );
    },

    async enroll(params: {
      factorType: 'totp';
      issuer?: string;
      friendlyName?: string;
    }): Promise<AuthMFAEnrollResponse> {
      const { data, error } = await fetchClient.post<
        AuthMFAEnrollResponse['data']
      >('/auth/v1/factors', {
        factor_type: params.factorType,
        issuer: params.issuer || 'ChessViewer',
        ...(params.friendlyName ? { friendly_name: params.friendlyName } : {})
      });
      return { data, error: toAuthError(error) };
    },

    async unenroll(params: {
      factorId: string;
    }): Promise<AuthMFAUnenrollResponse> {
      const { data, error } = await fetchClient.delete<
        AuthMFAUnenrollResponse['data']
      >(`/auth/v1/factors/${params.factorId}`);
      return { data, error: toAuthError(error) };
    },

    async getAuthenticatorAssuranceLevel(): Promise<AuthMFAGetAuthenticatorAssuranceLevelResponse> {
      const session = sessions.current;
      if (!session)
        return {
          data: null,
          error: { name: 'AuthSessionMissingError', message: 'No session' }
        };

      const payload = decodeUnverifiedJwtPayload(session.access_token);
      const currentLevel = payload?.aal ?? 'aal1';
      const { data, error } = await getUser();
      if (error) return { data: null, error };
      const hasVerifiedFactor = data.user?.factors?.some(
        (f) => f.status === 'verified'
      );
      return {
        data: {
          currentLevel,
          nextLevel: hasVerifiedFactor ? 'aal2' : currentLevel,
          currentAuthenticationMethods: payload?.amr ?? []
        },
        error: null
      };
    }
  };
}
