type OwnerListener = (next: string | null, previous: string | null) => void;

let owner: string | null = null;
const listeners = new Set<OwnerListener>();

export function accountOwner(): string | null {
  return owner;
}

export function setAccountOwner(next: string | null): void {
  if (next === owner) return;
  const previous = owner;
  owner = next;
  for (const listener of [...listeners]) listener(next, previous);
}

export function subscribeAccountOwner(listener: OwnerListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
