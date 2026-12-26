import { isFairyFEN } from 'problemist/fairy';
import { useCallback } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import {
  buildManualDatabaseUrl,
  MANUAL_PROVIDER_HOME_URL,
  MANUAL_PROVIDER_LABEL,
  type ManualDatabaseProvider
} from '@/modules/editor/database/databaseSearch';
import { DatabaseSearchPanel } from '@/modules/editor/database/DatabaseSearchPanel';
import { useDatabaseSearch } from '@/modules/editor/hooks/useDatabaseSearch';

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
        t(
          '{name} requires a login on their site. Log in at {url}, then run the search there.',
          {
            name: MANUAL_PROVIDER_LABEL[provider],
            url: MANUAL_PROVIDER_HOME_URL[provider]
          }
        ),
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
