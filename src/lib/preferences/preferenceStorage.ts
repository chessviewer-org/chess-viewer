import { localStore } from '@/lib/platform/browserStorage';
import { safeJSONParse } from '@/lib/utils/json';

export function readPreference<T extends string, Fallback = T>(
  key: string,
  isValid: (value: unknown) => value is T,
  fallback: Fallback
): T | Fallback {
  const raw = localStore.get(key);
  const parsed = safeJSONParse<unknown>(raw, null);
  if (isValid(parsed)) return parsed;
  return isValid(raw) ? raw : fallback;
}
