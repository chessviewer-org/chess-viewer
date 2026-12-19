import { safeJSONParse } from '@chessviewer-org/chess-viewer';

export function readPreference<T extends string>(
  key: string,
  isValid: (value: unknown) => value is T,
  fallback: T
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = safeJSONParse<unknown>(raw, null);
      if (isValid(parsed)) return parsed;
      if (isValid(raw)) return raw;
    }
  } catch {
    return fallback;
  }
  return fallback;
}
