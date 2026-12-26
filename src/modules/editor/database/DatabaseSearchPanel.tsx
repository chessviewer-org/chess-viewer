import { memo } from 'react';

import { Database, Globe } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type { ManualDatabaseProvider } from '@/modules/editor/database/databaseSearch';
import type { ProviderState } from '@/modules/editor/hooks/useDatabaseSearch';
import styles from '@/modules/editor/styles/database-search.module.scss';

import { ManualProviderRow } from './ManualProviderRow';
import { ProviderRow } from './ProviderRow';

interface DatabaseSearchPanelProps {
  standardProviders: { lichess: ProviderState; chessdb: ProviderState } | null;
  disabled: boolean;
  onOpenManualProvider: (provider: ManualDatabaseProvider) => void;
}

export const DatabaseSearchPanel = memo(function DatabaseSearchPanel({
  standardProviders,
  disabled,
  onOpenManualProvider
}: DatabaseSearchPanelProps) {
  return (
    <div className={styles.panel}>
      <span className={styles.title}>{t('Database Search')}</span>
      <fieldset
        className={styles.grid}
        disabled={disabled}
        title={
          disabled
            ? t('These database searches require standard chess positions.')
            : undefined
        }
      >
        {standardProviders && (
          <>
            <ProviderRow state={standardProviders.lichess} Icon={Globe} />
            <ProviderRow state={standardProviders.chessdb} Icon={Database} />
          </>
        )}
        <ManualProviderRow provider="pdb" onOpen={onOpenManualProvider} />
        <ManualProviderRow provider="yacpdb" onOpen={onOpenManualProvider} />
      </fieldset>
    </div>
  );
});

DatabaseSearchPanel.displayName = 'DatabaseSearchPanel';
