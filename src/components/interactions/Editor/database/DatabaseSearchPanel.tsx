import { memo } from 'react';

import { Database, Globe } from '@/assets/icons';
import styles from '@/components/interactions/Editor/styles/database-search.module.scss';
import type { ProviderState } from '@/shared/hooks/useDatabaseSearch';
import type { ManualDatabaseProvider } from '@/shared/utils/databaseSearch';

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
      <span className={styles.title}>Database Search</span>
      <fieldset
        className={styles.grid}
        disabled={disabled}
        title={
          disabled
            ? 'These database searches require standard chess positions.'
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
