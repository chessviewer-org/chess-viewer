import { safeJSONParse } from '@chessviewer-org/chess-viewer';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { isHydrating } from '@/shared/utils/hydration';
import { logger } from '@/shared/utils/logger';
import { trackPendingWrite } from '@/shared/utils/pendingWrites';
import { reportStorageFailure } from '@/shared/utils/storageHealth';
import {
  mirrorWorkspaceValue,
  readWorkspaceValue
} from '@/shared/utils/workspaceStore';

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

  const loadedKeyRef = useRef(isHydrating() ? null : key);
  const changedRef = useRef(false);
  const missingRef = useRef(false);
  const [storedValue, setStoredValue] = useState<T>(() => {
    const item = loadedKeyRef.current === null ? null : readStoredItem(key);
    missingRef.current = item === null;
    return item === null ? initialValue : safeJSONParse<T>(item, initialValue);
  });

  useEffect(() => {
    if (!missingRef.current) return;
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

  useLayoutEffect(() => {
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    const item = readStoredItem(key);
    missingRef.current = item === null;
    if (item !== null) setStoredValue(safeJSONParse<T>(item, initialValue));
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

  return [storedValue, setValue];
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
