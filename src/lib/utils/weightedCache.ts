interface WeightedCache<T> {
  get: (key: string) => T | undefined;
  set: (key: string, value: T) => void;
}

export function createWeightedCache<T>(
  maxEntries: number,
  maxWeight: number,
  weigh: (value: T) => number
): WeightedCache<T> {
  const entries = new Map<string, { value: T; weight: number }>();
  let total = 0;

  const drop = (key: string) => {
    total -= entries.get(key)?.weight ?? 0;
    entries.delete(key);
  };

  return {
    get: (key) => entries.get(key)?.value,
    set(key, value) {
      drop(key);
      const weight = weigh(value);
      if (weight > maxWeight) return;
      entries.set(key, { value, weight });
      total += weight;
      for (const oldest of entries.keys()) {
        if (entries.size <= maxEntries && total <= maxWeight) return;
        drop(oldest);
      }
    }
  };
}
