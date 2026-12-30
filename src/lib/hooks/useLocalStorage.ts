import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore
} from 'react';

import { localStore } from '@/lib/platform/browserStorage';
import { isHydrating } from '@/lib/platform/hydration';
import { logger } from '@/lib/platform/logger';
import { trackPendingWrite } from '@/lib/platform/pendingWrites';
import {
  mirrorWorkspaceValue,
  readWorkspaceValue
} from '@/lib/platform/workspaceStore';
import { safeJSONParse } from '@/lib/utils/json';

import { useLatestRef } from './useLatestRef';

const subscribeNever = () => () => {};
const clientSnapshot = () => false;

function writeToStorage(key: string, value: unknown) {
  const serialized = JSON.stringify(value);
  mirrorWorkspaceValue(key, serialized);
  localStore.set(key, serialized);
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, Dispatch<SetStateAction<T>>] {
  const pendingRef = useRef<{
    value: T;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  const hydrating = useSyncExternalStore(
    subscribeNever,
    clientSnapshot,
    isHydrating
  );
  const changedRef = useRef(false);
  const [loaded, setLoaded] = useState(() => {
    const item = hydrating ? null : localStore.get(key);
    return { key: hydrating ? null : key, missing: item === null, item };
  });
  const [storedValue, setStoredValue] = useState<T>(() =>
    loaded.item === null
      ? initialValue
      : safeJSONParse<T>(loaded.item, initialValue)
  );
  let value = storedValue;
  if (!hydrating && loaded.key !== key) {
    const item = localStore.get(key);
    setLoaded({ key, missing: item === null, item });
    value = item === null ? initialValue : safeJSONParse<T>(item, initialValue);
    setStoredValue(value);
  }

  const latest = useLatestRef({ missing: loaded.missing, initialValue });
  useEffect(() => {
    if (!latest.current.missing) return;
    let active = true;
    readWorkspaceValue(key).then(
      (item) => {
        if (!active || item === null || changedRef.current) return;
        setStoredValue(safeJSONParse<T>(item, latest.current.initialValue));
        localStore.set(key, item);
      },
      (error: unknown) => logger.error(`Error reading ${key}:`, error)
    );
    return () => {
      active = false;
    };
  }, [key, latest]);

  useLayoutEffect(() => {
    const flush = () => {
      const pending = pendingRef.current;
      if (!pending) return;
      clearTimeout(pending.timer);
      pendingRef.current = null;
      writeToStorage(key, pending.value);
    };
    return trackPendingWrite(flush);
  }, [key]);

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      setStoredValue((prev) => {
        const valueToStore = value instanceof Function ? value(prev) : value;

        if (Object.is(prev, valueToStore)) return prev;
        changedRef.current = true;

        clearTimeout(pendingRef.current?.timer);
        const timer = setTimeout(() => {
          pendingRef.current = null;
          writeToStorage(key, valueToStore);
        }, 300);
        pendingRef.current = { value: valueToStore, timer };

        return valueToStore;
      });
    },
    [key]
  );

  return [value, setValue];
}
