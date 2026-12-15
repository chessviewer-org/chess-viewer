import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'wouter';

import { useValueChange } from '@/shared/hooks/useValueChange';
import { withViewTransition } from '@/shared/utils/viewTransition';

export function useSearchParams() {
  const [search, setSearch] = useState(() => window.location.search);
  const [path] = useLocation();

  useEffect(() => {
    const handlePopState = () => setSearch(window.location.search);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useValueChange(path, () => setSearch(window.location.search));

  const searchParams = new URLSearchParams(search);

  const setSearchParams = useCallback(
    (
      params:
        | Record<string, string>
        | ((prev: URLSearchParams) => URLSearchParams),
      options?: { replace?: boolean; transition?: boolean }
    ) => {
      const nextParams =
        typeof params === 'function'
          ? params(new URLSearchParams(window.location.search))
          : new URLSearchParams(params);

      const newSearch = nextParams.toString()
        ? `?${nextParams.toString()}`
        : '';
      const newUrl =
        window.location.pathname + newSearch + window.location.hash;

      if (options?.replace) {
        window.history.replaceState(null, '', newUrl);
        setSearch(newSearch);
        return;
      }
      const update = () => {
        window.history.pushState(null, '', newUrl);
        setSearch(newSearch);
      };
      if (options?.transition === false) update();
      else withViewTransition(update);
    },
    []
  );

  return [searchParams, setSearchParams] as const;
}
