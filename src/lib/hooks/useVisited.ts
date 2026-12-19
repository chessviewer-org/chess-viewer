import { useState } from 'react';

export function useVisited<T>(current: T): (value: T) => boolean {
  const [visited] = useState(() => new Set<T>());
  visited.add(current);
  return (value) => visited.has(value);
}
