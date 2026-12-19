import { useCallback, useEffect } from 'react';
import { useLocation } from 'wouter';

import { useEscapeKey } from '@/lib/hooks/useKeyboard';
import { useSearchParams } from '@/lib/hooks/useSearchParams';
import type { PageTabGroup } from '@/ui/layout/Sidebar/PageTabs';

interface PageTabOptions {
  pending?: boolean;
  transition?: boolean;
  scrollToTop?: boolean;
}

export function usePageTab(
  groups: readonly PageTabGroup[],
  defaultTab: string,
  {
    pending = false,
    transition = false,
    scrollToTop = false
  }: PageTabOptions = {}
) {
  const [, navigate] = useLocation();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const valid = groups.some(({ items }) =>
    items.some(({ id }) => id === requested)
  );
  const activeTab = requested && valid ? requested : defaultTab;

  useEffect(() => {
    if (!pending && requested && !valid) {
      setParams({ tab: defaultTab }, { replace: true });
    }
  }, [defaultTab, pending, requested, setParams, valid]);

  const goHome = useCallback(() => navigate('/'), [navigate]);
  useEscapeKey(goHome);

  const selectTab = useCallback(
    (tab: string) => {
      setParams({ tab }, { transition });
      if (scrollToTop) window.scrollTo(0, 0);
    },
    [scrollToTop, setParams, transition]
  );

  return { activeTab, selectTab };
}
