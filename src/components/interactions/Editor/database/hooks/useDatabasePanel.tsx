import { useCallback } from 'react';

import { DatabaseSearchPanel } from '@/components/interactions/Editor/database/DatabaseSearchPanel';
import type { Notify } from '@/engines/core/types';
import { useDatabaseSearch } from '@/shared/hooks/useDatabaseSearch';
import {
  buildManualDatabaseUrl,
  MANUAL_PROVIDER_HOME_URL,
  MANUAL_PROVIDER_LABEL,
  type ManualDatabaseProvider
} from '@/shared/utils/databaseSearch';
import { isFairyFEN } from '@/shared/utils/fenParser';

export function useDatabasePanel(
  fen: string,
  variant: 'standard' | 'fairy',
  onNotify: Notify | undefined
) {
  const standardProviders = useDatabaseSearch(fen);
  const fairyPosition = isFairyFEN(fen);

  const openManualProvider = useCallback(
    (provider: ManualDatabaseProvider) => {
      onNotify?.(
        `${MANUAL_PROVIDER_LABEL[provider]} requires a login on their site. Log in at ${MANUAL_PROVIDER_HOME_URL[provider]}, then run the search there.`,
        'info'
      );
      window.open(
        fairyPosition
          ? MANUAL_PROVIDER_HOME_URL[provider]
          : buildManualDatabaseUrl(provider, fen),
        '_blank',
        'noopener,noreferrer'
      );
    },
    [fairyPosition, fen, onNotify]
  );

  return (
    <DatabaseSearchPanel
      standardProviders={variant === 'standard' ? standardProviders : null}
      disabled={variant === 'standard' && fairyPosition}
      onOpenManualProvider={openManualProvider}
    />
  );
}
