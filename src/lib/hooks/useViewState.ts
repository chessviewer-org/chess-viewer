import { useLayoutEffect, useState } from 'react';

import { isRecord, safeJSONParse } from '@/lib/utils/json';

function readView(key: string): unknown {
  try {
    return safeJSONParse<unknown>(sessionStorage.getItem(key), null);
  } catch {
    return null;
  }
}

function writeView(key: string, view: unknown) {
  try {
    if (view === undefined) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(view));
  } catch {
    return;
  }
}

export function useViewState<T>(
  key: string,
  initial: T,
  restore: (stored: unknown) => T
) {
  const [view, setView] = useState(() => restore(readView(key)));
  useLayoutEffect(
    () => writeView(key, view === initial ? undefined : view),
    [key, view, initial]
  );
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
