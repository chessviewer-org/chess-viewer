export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type JsonObject = { [key: string]: JsonValue };

export interface Identity {
  id: string;
  user_id?: string;
  identity_data?: JsonObject;
  provider?: string;
  created_at?: string;
  last_sign_in_at?: string;
  updated_at?: string;
}

export interface User {
  id: string;
  email?: string;
  phone?: string;
  created_at: string;
  role?: string;
  aud?: string;
  app_metadata: JsonObject & { provider?: string };
  user_metadata: JsonObject;
  factors?: Factor[];
  identities?: Identity[];
  last_sign_in_at?: string;
}

export interface Session {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at?: number;
  refresh_token: string;
  user: User;
  mfa_recovery?: true;
}

export interface AuthError {
  name: string;
  message: string;
  status?: number;
}

export interface AuthResponse {
  data: { user: User | null; session: Session | null };
  error: AuthError | null;
}

export interface SessionResponse {
  data: { session: Session | null };
  error: AuthError | null;
}

export interface UserResponse {
  data: { user: User | null };
  error: AuthError | null;
}

export interface Factor {
  id: string;
  created_at: string;
  updated_at: string;
  status: 'verified' | 'unverified';
  friendly_name?: string;
  factor_type: 'totp' | string;
}

export interface AuthMFAEnrollResponse {
  data: {
    id: string;
    type: 'totp';
    totp: {
      qr_code: string;
      secret: string;
      uri: string;
    };
  } | null;
  error: AuthError | null;
}

export interface AuthMFAChallengeResponse {
  data: {
    id: string;
    expires_at: string;
  } | null;
  error: AuthError | null;
}

export interface AuthMFAVerifyResponse {
  data: unknown | null;
  error: AuthError | null;
}

export interface AuthMFAListFactorsResponse {
  data: {
    all: Factor[];
    totp: Factor[];
  } | null;
  error: AuthError | null;
}

export interface AuthMFAUnenrollResponse {
  data: unknown | null;
  error: AuthError | null;
}

export interface AuthenticatorAssuranceLevel {
  currentLevel: 'aal1' | 'aal2' | string;
  nextLevel: 'aal1' | 'aal2' | string;
  currentAuthenticationMethods: Array<{ method: string; timestamp: number }>;
}

export interface AuthMFAGetAuthenticatorAssuranceLevelResponse {
  data: AuthenticatorAssuranceLevel | null;
  error: AuthError | null;
}

export interface PostgrestError {
  message: string;
  details: string;
  hint: string;
  code: string;
  status?: number;
}

export interface PostgrestResponse<T> {
  data: T | null;
  error: PostgrestError | null;
  count?: number | null;
  status?: number;
  statusText?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  user: User;
}

export type SignUpResponse = User & {
  user?: User | null;
  session?: Session | null;
};

export type AuthStateChangeCallback = (
  event: string,
  session: Session | null
) => void;
