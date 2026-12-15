import { memo } from 'react';

import { BookOpen, Library, LogIn } from '@/assets/icons';
import styles from '@/components/interactions/Editor/styles/database-search.module.scss';
import {
  MANUAL_PROVIDER_LABEL,
  type ManualDatabaseProvider
} from '@/shared/utils/databaseSearch';

const MANUAL_PROVIDER_ICON: Record<ManualDatabaseProvider, React.ElementType> =
  {
    pdb: Library,
    yacpdb: BookOpen
  };

export const ManualProviderRow = memo(function ManualProviderRow({
  provider,
  onOpen
}: {
  provider: ManualDatabaseProvider;
  onOpen: (provider: ManualDatabaseProvider) => void;
}) {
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
        aria-label={`Open ${MANUAL_PROVIDER_LABEL[provider]} (login required)`}
      >
        <LogIn className={styles.actionIcon} strokeWidth={2.5} />
        <span>Open</span>
      </button>
    </div>
  );
});
