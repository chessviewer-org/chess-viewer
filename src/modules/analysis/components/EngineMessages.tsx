import { t, tKnown } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import { classNames } from '@/ui/classNames';

interface EngineMessageProps {
  message: string | undefined;
  isError: boolean;
}

export function EngineMessage({ message, isError }: EngineMessageProps) {
  if (!message) return null;
  return (
    <p
      className={classNames(styles.notice, isError && styles.errorNotice)}
      role={isError ? 'alert' : 'status'}
    >
      {tKnown(message)}
    </p>
  );
}

interface RetryButtonProps {
  onRetry: () => void;
}

export function RetryButton({ onRetry }: RetryButtonProps) {
  return (
    <button type="button" className={styles.retry} onClick={onRetry}>
      {t('Retry')}
    </button>
  );
}
