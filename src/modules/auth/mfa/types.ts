export type MfaStatus = 'loading' | 'enabled' | 'disabled' | 'unknown';

export interface VerifiedFactor {
  id: string;
  friendlyName: string | null;
  createdAt: string | null;
}
