import { type ElementType, memo } from 'react';

import { BookOpen, Library, LogIn } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import {
  MANUAL_PROVIDER_LABEL,
  type ManualDatabaseProvider
} from '@/modules/editor/database/databaseSearch';
import styles from '@/modules/editor/styles/database-search.module.scss';

const MANUAL_PROVIDER_ICON: Record<ManualDatabaseProvider, ElementType> = {
  pdb: Library,
  yacpdb: BookOpen
};

interface ManualProviderRowProps {
  provider: ManualDatabaseProvider;
  onOpen: (provider: ManualDatabaseProvider) => void;
}

export const ManualProviderRow = memo(function ManualProviderRow({
  provider,
  onOpen
}: ManualProviderRowProps) {
  const Icon = MANUAL_PROVIDER_ICON[provider];
  return (
    <div className={styles.providerRow}>
      <div className={styles.providerMeta}>
        <Icon
          className={styles.providerIcon}
          strokeWidth={2}
          aria-hidden="true"
        />
        <span className={styles.providerLabel}>
          {MANUAL_PROVIDER_LABEL[provider]}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onOpen(provider)}
        className={styles.manualAction}
        aria-label={t('Open {name} (login required)', {
          name: MANUAL_PROVIDER_LABEL[provider]
        })}
      >
        <LogIn className={styles.actionIcon} strokeWidth={2.5} />
        <span>{t('Open')}</span>
      </button>
    </div>
  );
});
