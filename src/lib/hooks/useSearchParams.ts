import { useCallback, useMemo } from 'react';

import { withViewTransition } from '@/lib/platform/viewTransition';
import { changeAddress } from '@/lib/routing/address';
import { useSearch } from '@/lib/routing/hooks/useAddress';

export function useSearchParams() {
  const search = useSearch();
  const searchParams = useMemo(() => new URLSearchParams(search), [search]);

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

      const update = () =>
        changeAddress(newUrl, { replace: options?.replace ?? false });
      if (options?.replace || options?.transition === false) update();
      else withViewTransition(update);
    },
    []
  );

  return [searchParams, setSearchParams] as const;
}
