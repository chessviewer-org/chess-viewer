import { HardDrive } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/views/settings/styles/storage-usage.module.scss';

import { formatBytes } from './storageData';

export interface UsageRow {
  id: string;
  label: string;
  keys: readonly string[];
  bytes: number;
}

interface Props {
  usage: UsageRow[];
  onClear: (category: UsageRow) => void;
}

export function StorageUsage({ usage, onClear }: Props) {
  const totalBytes = usage.reduce((sum, c) => sum + c.bytes, 0);
  return (
    <section className="card-elevated">
      <div className={styles.header}>
        <h4 className={styles.title}>
          <HardDrive className={styles.icon} aria-hidden="true" />
          {t('Storage used on this browser')}
        </h4>
        <span className={styles.total}>{formatBytes(totalBytes)}</span>
      </div>
      <ul className={styles.list}>
        {usage.map((cat) => (
          <li key={cat.id} className={styles.item}>
            <span className={styles.label}>{cat.label}</span>
            <span className={styles.meta}>
              <span className={styles.size}>{formatBytes(cat.bytes)}</span>
              {cat.keys.length > 0 && (
                <button
                  type="button"
                  onClick={() => onClear(cat)}
                  disabled={cat.bytes === 0}
                  className={styles.clearButton}
                >
                  {t('Clear')}
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        {t(
          'Sizes count the saved data for this browser profile before compression, so the space used on disk can be smaller.'
        )}
      </p>
    </section>
  );
}
