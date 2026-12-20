type OwnerListener = (next: string | null, previous: string | null) => void;

let owner: string | null = null;
const listeners = new Set<OwnerListener>();

export function historyOwner(): string | null {
  return owner;
}

export function setHistoryOwner(next: string | null): void {
  if (next === owner) return;
  const previous = owner;
  owner = next;
  for (const listener of [...listeners]) listener(next, previous);
}

export function subscribeHistoryOwner(listener: OwnerListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
