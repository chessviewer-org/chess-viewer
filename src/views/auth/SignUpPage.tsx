import { type FormEvent, useState } from 'react';

import { t } from '@/lib/language/translate';
import { getAuthErrorMessage, supabase } from '@/modules/auth/core/Supabase';
import { Link } from '@/ui/Link';

import { AuthPage } from './AuthPage';
import {
  EmailField,
  PasswordField,
  SubmitButton
} from './components/AuthFields';
import { CheckEmailNotice } from './components/CheckEmailNotice';
import {
  MIN_PASSWORD_LENGTH,
  PasswordStrengthMeter
} from './components/PasswordStrengthMeter';
import styles from './styles/auth-forms.module.scss';
import { emailProblem } from './utils/authUtils';

function SignUpPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = (): boolean => {
    let valid = true;
    setEmailError('');
    setPasswordError('');
    setConfirmError('');

    const emailMessage = emailProblem(email);
    if (emailMessage) {
      setEmailError(emailMessage);
      valid = false;
    }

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
    }

    if (confirm !== password) {
      setConfirmError(t('Passwords do not match.'));
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password
      });

      if (signUpError) {
        setEmailError(getAuthErrorMessage(signUpError));
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setEmailError(t('An account with this email already exists.'));
        return;
      }

      setSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <AuthPage>
        <CheckEmailNotice
          message={t(
            'We sent a confirmation link to finish setting up your account.'
          )}
        />
      </AuthPage>
    );
  }

  return (
    <AuthPage>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t('Create your account')}</h1>
        <p className={styles.subtitle}>
          {t('Save your boards to the cloud and sync everywhere.')}
        </p>
      </div>

      <form
        id="signup-form"
        onSubmit={handleSubmit}
        noValidate
        className={styles.form}
      >
        <EmailField
          id="signup-email"
          value={email}
          onChange={setEmail}
          error={emailError}
        />
        <PasswordField
          id="signup-password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={passwordError}
        >
          <PasswordStrengthMeter value={password} />
        </PasswordField>
        <PasswordField
          id="signup-confirm"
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
          label={t('Create Account')}
          pendingLabel={t('Creating account…')}
        />
      </form>

      <p className={styles.footer}>
        {t('Already have an account?')}{' '}
        <Link href="/auth/sign-in" className={styles.link}>
          {t('Sign in')}
        </Link>
      </p>
    </AuthPage>
  );
}

export default SignUpPage;
