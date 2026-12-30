import { MailCheck } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import { Link } from '@/ui/Link';
import styles from '@/views/auth/styles/auth-forms.module.scss';

interface CheckEmailNoticeProps {
  message: string;
}

export function CheckEmailNotice({ message }: CheckEmailNoticeProps) {
  return (
    <div className={styles.successCard}>
      <div className={`${styles.badge} ${styles.successBadge}`}>
        <MailCheck className={styles.badgeIcon} aria-hidden="true" />
      </div>
      <h1 className={`${styles.statusTitle} ${styles.successTitle}`}>
        {t('Check your email')}
      </h1>
      <p className={styles.bodyText}>{message}</p>
      <Link
        href="/auth/sign-in"
        className={`${styles.link} ${styles.successLink}`}
      >
        {t('Back to Sign In')}
      </Link>
    </div>
  );
}
