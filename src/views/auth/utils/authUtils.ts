import { t } from '@/lib/language/translate';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailProblem(email: string): string {
  const value = email.trim();
  if (!value) return t('Email is required.');
  return EMAIL_PATTERN.test(value)
    ? ''
    : t('Please enter a valid email address.');
}

const RECOVERY_KEY = 'chessviewer-password-recovery';

interface RecoveryFragment {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export function parseRecoveryFragment(hash: string): RecoveryFragment | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const tokenType = params.get('token_type');
  const expiresIn = params.get('expires_in');
  if (params.get('type') !== 'recovery') return null;
  if (!accessToken || !refreshToken || !tokenType) return null;
  if (!expiresIn || !/^[1-9]\d*$/.test(expiresIn)) return null;
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: Number(expiresIn),
    token_type: tokenType
  };
}

export function isPasswordRecoveryPending(): boolean {
  return sessionStorage.getItem(RECOVERY_KEY) === '1';
}

export function markPasswordRecovery(): void {
  sessionStorage.setItem(RECOVERY_KEY, '1');
}

export function clearPasswordRecovery(): void {
  sessionStorage.removeItem(RECOVERY_KEY);
}
