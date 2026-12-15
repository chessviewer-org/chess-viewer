import { useCallback, useEffect, useState } from 'react';

import { syncStorage } from '@/auth/storage/syncStorage';
import { logger } from '@/shared/utils/logger';
import { hydrateFromSync } from '@/shared/utils/syncHydration';

export function syncFromCloud(
  key: string,
  event: string,
  isValid: (v: unknown) => boolean
): () => void {
  let cancelled = false;

  const run = () =>
    hydrateFromSync(
      key,
      (decoded) => {
        if (!isValid(decoded)) return;
        const next = JSON.stringify(decoded);
        if (window.localStorage.getItem(key) !== next) {
          window.localStorage.setItem(key, next);
          window.dispatchEvent(new Event(event));
        }
      },
      () => cancelled,
      key
    );

  const idle = typeof requestIdleCallback !== 'undefined';
  const id = idle ? requestIdleCallback(run) : window.setTimeout(run, 100);

  return () => {
    cancelled = true;
    if (idle) cancelIdleCallback(id as number);
    else clearTimeout(id);
  };
}

export function usePreferenceSetting<T extends string>(
  key: string,
  event: string,
  read: () => T
): [T, (next: T) => void] {
  const [pref, setPref] = useState(read);

  useEffect(() => {
    const sync = () => setPref(read());
    window.addEventListener(event, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(event, sync);
      window.removeEventListener('storage', sync);
    };
  }, [event, read]);

  const select = useCallback(
    (next: T) => {
      setPref(next);
      try {
        const value = JSON.stringify(next);
        window.localStorage.setItem(key, value);
        void syncStorage?.set(key, value);
        window.dispatchEvent(new Event(event));
      } catch (err) {
        logger.error(`${key} save failed:`, err);
      }
    },
    [key, event]
  );

  return [pref, select];
}

// Color vision
