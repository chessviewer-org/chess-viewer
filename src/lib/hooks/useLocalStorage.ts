import { safeJSONParse } from '@chessviewer-org/chess-viewer';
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
  const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingValueRef = useRef<{ value: T } | null>(null);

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
    if (item !== null) {
      value = safeJSONParse<T>(item, initialValue);
      setStoredValue(value);
    }
  }

  useEffect(() => {
    if (!loaded.missing) return;
    let active = true;
    readWorkspaceValue(key).then(
      (item) => {
        if (!active || item === null || changedRef.current) return;
        setStoredValue(safeJSONParse<T>(item, initialValue));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Flush before the next page reads settings (Preact 11 defers passive cleanup).
  useLayoutEffect(() => {
    const flush = () => {
      if (debounceTimeoutRef.current && pendingValueRef.current !== null) {
        clearTimeout(debounceTimeoutRef.current);
        writeToStorage(key, pendingValueRef.current.value);
        debounceTimeoutRef.current = null;
        pendingValueRef.current = null;
      }
    };
    const untrack = trackPendingWrite(flush);
    return () => {
      untrack();
      flush();
    };
  }, [key]);

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      setStoredValue((prev) => {
        const valueToStore = value instanceof Function ? value(prev) : value;

        if (Object.is(prev, valueToStore)) return prev;
        changedRef.current = true;

        if (debounceTimeoutRef.current)
          clearTimeout(debounceTimeoutRef.current);
        pendingValueRef.current = { value: valueToStore };
        debounceTimeoutRef.current = setTimeout(() => {
          writeToStorage(key, valueToStore);
          pendingValueRef.current = null;
          debounceTimeoutRef.current = null;
        }, 300);

        return valueToStore;
      });
    },
    [key]
  );

  return [value, setValue];
}

export function useDebouncedCommit(
  delayMs: number
): (commit: () => void) => void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const flush = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      const commit = pendingRef.current;
      pendingRef.current = null;
      commit?.();
    };
    const untrack = trackPendingWrite(flush);
    return () => {
      untrack();
      flush();
    };
  }, []);

  return useCallback(
    (commit: () => void) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      pendingRef.current = commit;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        pendingRef.current = null;
        commit();
      }, delayMs);
    },
    [delayMs]
  );
}
