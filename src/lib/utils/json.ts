const PROTOTYPE_POISON_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype'
]);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function safeJSONParse<T>(
  jsonString: string | null | undefined,
  fallback: T
): T {
  if (!jsonString || typeof jsonString !== 'string') return fallback;
  try {
    const parsed: unknown = JSON.parse(jsonString, (key, value: unknown) =>
      key !== '' && PROTOTYPE_POISON_KEYS.has(key) ? undefined : value
    );
    return parsed === null || parsed === undefined ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}
