export function storageKeys(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, index) =>
    storage.key(index)
  ).filter((key) => key !== null);
}
