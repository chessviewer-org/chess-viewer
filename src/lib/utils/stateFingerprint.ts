import { storageKeys } from './storageKeys';

export const SNAPSHOT_KEY = 'cv_page_snapshot';
export const ANALYSIS_RESUME_PREFIX = 'cv_analysis_resume:';

function storageEntries(storage: Storage, prefix: string): string[] {
  return storageKeys(storage)
    .filter(
      (key) => key !== SNAPSHOT_KEY && !key.startsWith(ANALYSIS_RESUME_PREFIX)
    )
    .map((key) => `${prefix}${key}\u0000${storage.getItem(key) ?? ''}`);
}

export function stateFingerprint(): string {
  const entries = [
    ...storageEntries(localStorage, 'l:'),
    ...storageEntries(sessionStorage, 's:')
  ].sort();
  let hash = 5381;
  for (const entry of entries) {
    for (let index = 0; index < entry.length; index++) {
      hash = (Math.imul(hash, 33) ^ entry.charCodeAt(index)) >>> 0;
    }
    hash = Math.imul(hash, 33) >>> 0;
  }
  return hash.toString(36);
}
