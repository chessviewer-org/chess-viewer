export function memoizeString<T>(
  compute: (key: string) => T,
  { limit = 256, maxKeyLength = 4096 } = {}
): (key: string) => T {
  const cache = new Map<string, { value: T }>();
  return (key) => {
    if (typeof key !== 'string' || key.length > maxKeyLength)
      return compute(key);
    const hit = cache.get(key);
    if (hit) {
      cache.delete(key);
      cache.set(key, hit);
      return hit.value;
    }
    const value = compute(key);
    cache.set(key, { value });
    if (cache.size > limit) {
      const [oldest] = cache.keys();
      if (oldest !== undefined) cache.delete(oldest);
    }
    return value;
  };
}
