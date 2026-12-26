import { Loader2 } from '@/assets/icons';
import { t } from '@/lib/language/translate';

import styles from './styles/two-factor-status-cards.module.scss';

export function LoadingCard() {
  return (
    <div className={styles.row} aria-busy="true">
      <p className={styles.status}>
        <Loader2
          className={`${styles.spinner} animate-spin`}
          aria-hidden="true"
        />
        {t('Checking status…')}
      </p>
    </div>
  );
}

export function EnabledCard({
  isDisabling,
  onDisable
}: {
  isDisabling: boolean;
  onDisable: () => void;
}) {
  return (
    <div className={styles.row}>
      <p className={styles.status}>
        <span className={styles.dot} data-on="" aria-hidden="true" />
        {t('Enabled. Sign-ins need a code from your authenticator app.')}
      </p>
      <button
        type="button"
        onClick={onDisable}
        disabled={isDisabling}
        className={styles.disableButton}
      >
        {isDisabling ? t('Disabling…') : t('Disable 2FA')}
      </button>
    </div>
  );
}

export function UnknownCard({
  isChecking,
  onRetry
}: {
  isChecking: boolean;
  onRetry: () => void;
}) {
  return (
    <div className={styles.row}>
      <p className={styles.status} role="alert">
        <span className={styles.dot} aria-hidden="true" />
        {t('We could not check whether two-factor sign-in is on.')}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isChecking}
        className={styles.startButton}
      >
        {isChecking ? t('Checking…') : t('Try again')}
      </button>
    </div>
  );
}

export function SetupStartCard({
  isSubmitting,
  isMfaUnavailable,
  onStart
}: {
  isSubmitting: boolean;
  isMfaUnavailable: boolean;
  onStart: () => void;
}) {
  return (
    <div className={styles.row}>
      <p className={styles.status}>
        <span className={styles.dot} aria-hidden="true" />
        {isMfaUnavailable
          ? t('Two-factor sign-in is not available on this server.')
          : t('Not enabled. We recommend turning this on.')}
      </p>
      <button
        type="button"
        onClick={onStart}
        disabled={isSubmitting || isMfaUnavailable}
        className={styles.startButton}
      >
        {isSubmitting ? t('Starting…') : t('Set up 2FA')}
      </button>
    </div>
  );
}
