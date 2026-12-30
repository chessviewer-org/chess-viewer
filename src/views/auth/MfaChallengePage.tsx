import { type FormEvent, useState } from 'react';

import { Loader2 } from '@/assets/icons';
import { KeyRound, ShieldAlert } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import { focusOnMount } from '@/lib/utils/focusOnMount';
import { supabase } from '@/modules/auth/core/Supabase';
import { Link } from '@/ui/Link';

import { AuthPage } from './AuthPage';
import styles from './styles/auth-forms.module.scss';
import { isPasswordRecoveryPending } from './utils/authUtils';

type MfaMode = 'totp' | 'backup';

function MfaChallengePage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<MfaMode>('totp');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVerifyTotp = async () => {
    const { data: factors, error: factorsError } =
      await supabase.auth.mfa.listFactors();
    if (!factors) throw new Error(factorsError?.message);

    const [totpFactor] = factors.totp;
    if (!totpFactor) throw new Error(t('No verified TOTP factor found.'));

    const { data: challenge, error: challengeError } =
      await supabase.auth.mfa.challenge({ factorId: totpFactor.id });
    if (!challenge) throw new Error(challengeError?.message);

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: totpFactor.id,
      challengeId: challenge.id,
      code: code.trim()
    });
    if (verifyError) throw new Error(t('Invalid verification code.'));
  };

  const handleVerifyBackup = async () => {
    const { data: isValid, error: verifyError } = await supabase.rpc(
      'verify_recovery_code',
      { code: code.trim().toUpperCase() }
    );
    if (verifyError || !isValid)
      throw new Error(t('Invalid or already used backup code.'));
    supabase.auth.mfa.completeRecovery();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      if (mode === 'totp') {
        await handleVerifyTotp();
      } else {
        await handleVerifyBackup();
      }
      navigate(isPasswordRecoveryPending() ? '/auth/reset-password' : '/');
    } catch (err: unknown) {
      logger.error('MFA verification error:', err);
      setError(err instanceof Error ? err.message : t('Verification failed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isTotp = mode === 'totp';

  return (
    <AuthPage>
      <div className={styles.challenge}>
        <div className={styles.challengeHeader}>
          <div className={styles.badge}>
            {isTotp ? (
              <ShieldAlert className={styles.badgeIcon} aria-hidden="true" />
            ) : (
              <KeyRound className={styles.badgeIcon} aria-hidden="true" />
            )}
          </div>
          <h1 className={styles.statusTitle}>
            {isTotp
              ? t('Two-Factor Authentication')
              : t('Backup Code Verification')}
          </h1>
          <p className={styles.challengeText}>
            {isTotp
              ? t('Enter the 6-digit code from your authenticator app.')
              : t('Enter one of your 16-character recovery codes.')}
          </p>
        </div>

        {error && (
          <div role="alert" className={styles.challengeError}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <label htmlFor="mfa-code" className="sr-only">
            {isTotp ? t('Authenticator code') : t('Backup recovery code')}
          </label>
          <input
            id="mfa-code"
            type="text"
            inputMode={isTotp ? 'numeric' : 'text'}
            placeholder={isTotp ? '000000' : 'A1B2C3D4E5F6A7B8'}
            className={styles.codeInput}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={isTotp ? 6 : 16}
            required
            ref={focusOnMount}
            autoComplete="one-time-code"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className={styles.submitButton}
          >
            {isSubmitting && (
              <Loader2
                className={`${styles.spinner} animate-spin`}
                aria-hidden="true"
              />
            )}
            {isSubmitting ? t('Verifying…') : t('Verify & Sign In')}
          </button>
        </form>

        <div className={styles.challengeLinks}>
          <button
            type="button"
            onClick={() => {
              setMode(isTotp ? 'backup' : 'totp');
              setCode('');
              setError('');
            }}
            className={`${styles.link} ${styles.smallLink} ${styles.underlinedLink}`}
          >
            {isTotp
              ? t('Use a backup code instead')
              : t('Use authenticator app')}
          </button>

          <Link href="/auth/sign-in" className={styles.mutedLink}>
            {t('Back to Sign In')}
          </Link>
        </div>
      </div>
    </AuthPage>
  );
}

export default MfaChallengePage;
