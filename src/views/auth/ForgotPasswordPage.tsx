import { type FormEvent, useState } from 'react';

import { t } from '@/lib/language/translate';
import { getAuthErrorMessage, supabase } from '@/modules/auth/core/Supabase';
import { Link } from '@/ui/Link';

import { AuthPage } from './AuthPage';
import { EmailField, SubmitButton } from './components/AuthFields';
import { CheckEmailNotice } from './components/CheckEmailNotice';
import styles from './styles/auth-forms.module.scss';
import { emailProblem } from './utils/authUtils';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEmailError('');

    const emailMessage = emailProblem(email);
    if (emailMessage) {
      setEmailError(emailMessage);
      return;
    }

    setIsSubmitting(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/auth/reset-password` }
      );

      if (resetError) {
        setEmailError(getAuthErrorMessage(resetError));
        return;
      }

      setSent(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthPage>
        <CheckEmailNotice
          message={t(
            'If an account exists for that address, we sent a reset link.'
          )}
        />
      </AuthPage>
    );
  }

  return (
    <AuthPage>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t('Reset your password')}</h1>
        <p className={styles.subtitle}>
          {t("Enter your email and we'll send you a reset link.")}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <EmailField
          id="forgot-email"
          value={email}
          onChange={setEmail}
          error={emailError}
        />

        <SubmitButton
          pending={isSubmitting}
          label={t('Send reset link')}
          pendingLabel={t('Sending…')}
        />
      </form>

      <p className={styles.footer}>
        <Link href="/auth/sign-in" className={styles.link}>
          {t('Back to Sign In')}
        </Link>
      </p>
    </AuthPage>
  );
}

export default ForgotPasswordPage;
