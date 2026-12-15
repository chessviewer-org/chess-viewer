import { useCallback, useState } from 'react';

import { useSearchParams } from '@/shared/hooks/useSearchParams';
import { useValueChange } from '@/shared/hooks/useValueChange';
import { withViewTransition } from '@/shared/utils/viewTransition';

export type ExportTab = 'board-style' | 'export-settings';

export function useExportTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab =
    searchParams.get('tab') === 'export-settings'
      ? 'export-settings'
      : 'board-style';
  const [activeTab, setActiveTabState] = useState<ExportTab>(urlTab);

  const setActiveTab = useCallback(
    (tab: ExportTab) =>
      withViewTransition(() => {
        setActiveTabState(tab);
        setSearchParams(
          (prev) => {
            prev.set('tab', tab);
            return prev;
          },
          { replace: true }
        );
      }),
    [setSearchParams]
  );

  useValueChange(urlTab, () => setActiveTabState(urlTab));

  return [activeTab, setActiveTab] as const;
}
