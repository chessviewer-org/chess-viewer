import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';

export function EngineMessage({
  message,
  isError
}: {
  message: string | undefined;
  isError: boolean;
}) {
  if (!message) return null;
  return (
    <p
      className={`${styles.notice} ${isError ? styles.errorNotice : ''}`}
      role={isError ? 'alert' : 'status'}
    >
      {message}
    </p>
  );
}

export function RetryButton({ onRetry }: { onRetry: () => void }) {
  return (
    <button type="button" className={styles.retry} onClick={onRetry}>
      Retry
    </button>
  );
}
