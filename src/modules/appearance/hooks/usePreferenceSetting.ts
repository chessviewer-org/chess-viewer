import { useCallback, useEffect, useState } from 'react';

import { localStore } from '@/lib/platform/browserStorage';
import { whenIdle } from '@/lib/platform/whenIdle';
import { hydrateFromSync } from '@/modules/auth/storage/syncHydration';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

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
        if (localStore.get(key) !== next && localStore.set(key, next))
          window.dispatchEvent(new Event(event));
      },
      () => cancelled,
      key
    );

  const cancel = whenIdle(run);

  return () => {
    cancelled = true;
    cancel();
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
      const value = JSON.stringify(next);
      if (!localStore.set(key, value)) return;
      void syncStorage.set(key, value);
      window.dispatchEvent(new Event(event));
    },
    [key, event]
  );

  return [pref, select];
}
