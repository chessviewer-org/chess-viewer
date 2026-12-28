import { type FormEvent, useState } from 'react';

import { t } from '@/lib/language/translate';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import { getAuthErrorMessage, supabase } from '@/modules/auth/core/Supabase';
import { Link } from '@/ui/Link';

import { AuthPage } from './AuthPage';
import {
  EmailField,
  PasswordField,
  SubmitButton
} from './components/AuthFields';
import styles from './styles/auth-forms.module.scss';
import { emailProblem } from './utils/authUtils';

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    let valid = true;
    setEmailError('');
    setPasswordError('');
    setFormError('');

    const emailMessage = emailProblem(email);
    if (emailMessage) {
      setEmailError(emailMessage);
      valid = false;
    }

    if (!password) {
      setPasswordError(t('Password is required.'));
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (signInError) {
        setFormError(getAuthErrorMessage(signInError));
        return;
      }

      const { data: aal, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (
        !aalError &&
        aal?.nextLevel === 'aal2' &&
        aal.nextLevel !== aal.currentLevel
      ) {
        navigate('/auth/mfa');
        return;
      }

      navigate('/');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthPage>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t('Welcome back')}</h1>
        <p className={styles.subtitle}>
          {t('Sign in to sync your boards across devices.')}
        </p>
      </div>

      <form
        id="signin-form"
        onSubmit={handleSubmit}
        noValidate
        className={styles.form}
      >
        {formError && (
          <div role="alert" className={styles.formError}>
            {formError}
          </div>
        )}

        <EmailField
          id="signin-email"
          value={email}
          onChange={setEmail}
          error={emailError}
        />
        <PasswordField
          id="signin-password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={passwordError}
        />

        <div className={styles.forgotRow}>
          <Link
            href="/auth/forgot-password"
            className={`${styles.link} ${styles.smallLink}`}
          >
            {t('Forgot password?')}
          </Link>
        </div>

        <SubmitButton
          pending={isSubmitting}
          label={t('Sign In')}
          pendingLabel={t('Signing in…')}
        />
      </form>

      <p className={styles.footer}>
        {t('New here?')}{' '}
        <Link href="/auth/sign-up" className={styles.link}>
          {t('Create an account')}
        </Link>
      </p>
    </AuthPage>
  );
}

export default SignInPage;
