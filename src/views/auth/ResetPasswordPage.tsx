import { type FormEvent, useLayoutEffect, useState } from 'react';

import { t } from '@/lib/language/translate';
import { changeAddress } from '@/lib/routing/address';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import { getAuthErrorMessage, supabase } from '@/modules/auth/core/Supabase';
import { Link } from '@/ui/Link';

import { AuthPage } from './AuthPage';
import { PasswordField, SubmitButton } from './components/AuthFields';
import { MIN_PASSWORD_LENGTH } from './components/PasswordStrengthMeter';
import styles from './styles/auth-forms.module.scss';
import {
  clearPasswordRecovery,
  isPasswordRecoveryPending,
  markPasswordRecovery,
  parseRecoveryFragment
} from './utils/authUtils';

const MAX_PASSWORD_LENGTH = 128;

type Phase = 'checking' | 'ready' | 'invalid';

const hasRecoverySession = () =>
  isPasswordRecoveryPending() && supabase.auth.getVerifiedSession() !== null;

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useLayoutEffect(() => {
    const { hash, pathname, search } = window.location;
    if (hash) changeAddress(pathname + search, { replace: true });
    const tokens = parseRecoveryFragment(hash);
    if (!tokens) {
      setPhase(hasRecoverySession() ? 'ready' : 'invalid');
      return;
    }

    let active = true;
    void supabase.auth.establishRecoverySession(tokens).then(({ error }) => {
      if (!active) return;
      if (error) {
        setPhase('invalid');
        return;
      }
      markPasswordRecovery();
      if (supabase.auth.getVerifiedSession() === null) navigate('/auth/mfa');
      else setPhase('ready');
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const validate = (): boolean => {
    setPasswordError('');
    setConfirmError('');
    let valid = true;

    if (!password) {
      setPasswordError(t('Password is required.'));
      valid = false;
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(
        t('Password must be at least {count} characters.', {
          count: MIN_PASSWORD_LENGTH
        })
      );
      valid = false;
    } else if (password.length > MAX_PASSWORD_LENGTH) {
      setPasswordError(
        t('Password must be at most {count} characters.', {
          count: MAX_PASSWORD_LENGTH
        })
      );
      valid = false;
    }

    if (confirm !== password) {
      setConfirmError(t('Passwords do not match.'));
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFormError(getAuthErrorMessage(error));
        return;
      }
      clearPasswordRecovery();
      navigate('/');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (phase === 'checking') return <AuthPage>{null}</AuthPage>;

  if (phase === 'invalid') {
    return (
      <AuthPage>
        <div className={styles.challenge}>
          <h1 className={styles.statusTitle}>{t('Link invalid or expired')}</h1>
          <p className={styles.bodyText}>
            {t('This password reset link can no longer be used.')}
          </p>
          <Link href="/auth/forgot-password" className={styles.link}>
            {t('Request a new reset link')}
          </Link>
        </div>
      </AuthPage>
    );
  }

  return (
    <AuthPage>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t('Set a new password')}</h1>
        <p className={styles.subtitle}>
          {t('Choose a new password for your account.')}
        </p>
      </div>

      <form
        id="reset-password-form"
        onSubmit={handleSubmit}
        noValidate
        className={styles.form}
      >
        {formError && (
          <div role="alert" className={styles.formError}>
            {formError}
          </div>
        )}

        <PasswordField
          id="reset-password"
          label={t('New Password')}
          autoComplete="new-password"
          toggleNoun={t('new password')}
          value={password}
          onChange={setPassword}
          error={passwordError}
        />
        <PasswordField
          id="reset-confirm"
          label={t('Confirm Password')}
          name="confirm-password"
          autoComplete="new-password"
          toggleNoun={t('confirm password')}
          value={confirm}
          onChange={setConfirm}
          error={confirmError}
        />

        <SubmitButton
          pending={isSubmitting}
          label={t('Update Password')}
          pendingLabel={t('Updating…')}
        />
      </form>
    </AuthPage>
  );
}

export default ResetPasswordPage;
