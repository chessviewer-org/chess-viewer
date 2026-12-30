import { useState } from 'react';

import { Mail } from '@/assets/icons';
import { useValueChange } from '@/lib/hooks/useValueChange';
import { t } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { supabase } from '@/modules/auth/core/Supabase';
import styles from '@/views/settings/styles/email-card.module.scss';

const MAX_EMAIL = 320;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface EmailCardProps {
  currentEmail: string;
  showAlert: (title: string, message: string, type?: 'info' | 'danger') => void;
}

export function EmailCard({ currentEmail, showAlert }: EmailCardProps) {
  const [draft, setDraft] = useState(currentEmail);
  const [submitting, setSubmitting] = useState(false);

  useValueChange(currentEmail, () => setDraft(currentEmail));

  const next = draft.trim().slice(0, MAX_EMAIL);
  const valid = EMAIL_RE.test(next);
  const isDirty = valid && next.toLowerCase() !== currentEmail.toLowerCase();

  const handleSubmit = async () => {
    if (!isDirty || submitting) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: next });
      if (error) throw error;
      showAlert(
        t('Confirm your new email'),
        t(
          'We sent a confirmation link to {email}. Your email changes once you click that link. Until then you keep signing in with your current address.',
          { email: next }
        ),
        'info'
      );
    } catch (error: unknown) {
      logger.warn('Email update failed:', error);
      showAlert(
        t('Could not update email'),
        t(
          'Something went wrong updating your email. Please try again in a moment.'
        ),
        'danger'
      );
      setDraft(currentEmail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`${styles.root} card-elevated`}>
      <div className={styles.field}>
        <label htmlFor="account-email" className={styles.label}>
          <Mail className={styles.icon} aria-hidden="true" />
          {t('Email Address')}
        </label>
        <div className={styles.row}>
          <input
            id="account-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={draft}
            maxLength={MAX_EMAIL}
            disabled={submitting}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSubmit();
            }}
            placeholder="you@example.com"
            aria-invalid={draft.length > 0 && !valid}
            className="input-field"
          />
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!isDirty || submitting}
            className={`${styles.submit} focus-ring`}
          >
            {submitting ? t('Sending…') : t('Update Email')}
          </button>
        </div>
      </div>
      <p className={styles.note}>
        {t(
          'Changing your email sends a confirmation link to the new address. The change takes effect only after you confirm it.'
        )}
      </p>
    </section>
  );
}
