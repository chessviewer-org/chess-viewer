import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore
} from 'react';

import { isHydrating } from '@/lib/platform/hydration';
import { logger } from '@/lib/platform/logger';
import { trackPendingWrite } from '@/lib/platform/pendingWrites';
import { reportStorageFailure } from '@/lib/platform/storageHealth';
import {
  mirrorWorkspaceValue,
  readWorkspaceValue
} from '@/lib/platform/workspaceStore';
import { safeJSONParse } from '@/lib/utils/json';

import { useLatestRef } from './useLatestRef';

const subscribeNever = () => () => {};
const clientSnapshot = () => false;

function readStoredItem(storageKey: string): string | null {
  try {
    return window.localStorage.getItem(storageKey);
  } catch (error: unknown) {
    logger.error(`Error loading ${storageKey} from localStorage:`, error);
    return null;
  }
}

function writeToStorage<T>(storageKey: string, value: T) {
  const serialized = JSON.stringify(value);
  mirrorWorkspaceValue(storageKey, serialized);
  try {
    window.localStorage.setItem(storageKey, serialized);
  } catch (error: unknown) {
    reportStorageFailure(`Error saving ${storageKey} to localStorage`, error);
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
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
    const item = hydrating ? null : readStoredItem(key);
    return { key: hydrating ? null : key, missing: item === null, item };
  });
  const [storedValue, setStoredValue] = useState<T>(() =>
    loaded.item === null
      ? initialValue
      : safeJSONParse<T>(loaded.item, initialValue)
  );
  let value = storedValue;
  if (!hydrating && loaded.key !== key) {
    const item = readStoredItem(key);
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
        try {
          window.localStorage.setItem(key, item);
        } catch (error: unknown) {
          reportStorageFailure(`Error restoring ${key}`, error);
        }
      },
      (error: unknown) => logger.error(`Error reading ${key}:`, error)
    );
    return () => {
      active = false;
    };
  }, [key, latest]);

  // Flush before the next page reads settings (Preact 11 defers passive cleanup).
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
