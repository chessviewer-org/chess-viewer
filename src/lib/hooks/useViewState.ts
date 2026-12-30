import { useLayoutEffect, useState } from 'react';

import { tabStore } from '@/lib/platform/browserStorage';
import { isRecord, safeJSONParse } from '@/lib/utils/json';

export function useViewState<T>(
  key: string,
  initial: T,
  restore: (stored: unknown) => T
) {
  const [view, setView] = useState(() =>
    restore(safeJSONParse<unknown>(tabStore.get(key), null))
  );
  useLayoutEffect(() => {
    if (view === initial) tabStore.remove(key);
    else tabStore.set(key, JSON.stringify(view));
  }, [key, view, initial]);
  return [view, setView] as const;
}

export const pageIndex = (stored: unknown): number =>
  typeof stored === 'number' && Number.isSafeInteger(stored) && stored > 0
    ? stored
    : 0;

export const textValue = (stored: unknown): string =>
  typeof stored === 'string' ? stored : '';

export const oneOf =
  <const T>(values: readonly T[], fallback: T) =>
  (stored: unknown): T =>
    values.find((value) => value === stored) ?? fallback;

export const recordOf = (stored: unknown): Record<string, unknown> =>
  isRecord(stored) ? stored : {};
