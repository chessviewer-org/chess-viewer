import { useCallback } from 'react';

import { useSearchParams } from '@/lib/hooks/useSearchParams';
import { withViewTransition } from '@/lib/platform/viewTransition';

export type ExportTab = 'board-style' | 'export-settings';

export function useExportTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: ExportTab =
    searchParams.get('tab') === 'export-settings'
      ? 'export-settings'
      : 'board-style';

  const setActiveTab = useCallback(
    (tab: ExportTab) =>
      withViewTransition(() =>
        setSearchParams(
          (prev) => {
            prev.set('tab', tab);
            return prev;
          },
          { replace: true }
        )
      ),
    [setSearchParams]
  );

  return [activeTab, setActiveTab] as const;
}
