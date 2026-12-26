import { t } from '@/lib/language/translate';

import styles from './styles/fairy-problem.module.scss';

interface Props {
  status: string;
  state: 'error' | 'dirty' | 'saved';
  dirty: boolean;
  onDiscard: () => void;
  onApply: () => void;
}

export function ProblemActionBar({
  status,
  state,
  dirty,
  onDiscard,
  onApply
}: Props) {
  return (
    <div className={styles.actionBar} data-pending={dirty || undefined}>
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={styles.status}
        data-state={state}
      >
        {status}
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.discardButton}
          disabled={!dirty}
          onClick={onDiscard}
        >
          {t('Discard')}
        </button>
        <button
          type="button"
          onClick={onApply}
          disabled={!dirty}
          className={styles.applyButton}
        >
          {t('Apply to board')}
        </button>
      </div>
    </div>
  );
}
