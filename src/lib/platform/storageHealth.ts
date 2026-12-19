import { logger } from './logger';

export const STORAGE_FULL_EVENT = 'cv:storage-full';
const NEARLY_FULL_RATIO = 0.9;

let persistenceRequested = false;

export function isQuotaError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

export function reportStorageFailure(context: string, error: unknown): void {
  if (isQuotaError(error)) {
    window.dispatchEvent(new Event(STORAGE_FULL_EVENT));
    return;
  }
  logger.error(`${context}:`, error);
}

export async function isStorageNearlyFull(): Promise<boolean> {
  try {
    const { usage = 0, quota = 0 } =
      (await navigator.storage?.estimate?.()) ?? {};
    return quota > 0 && usage / quota >= NEARLY_FULL_RATIO;
  } catch {
    return false;
  }
}

export function keepStorageOnDevice(): void {
  if (persistenceRequested) return;
  persistenceRequested = true;
  navigator.storage?.persist?.().catch(() => false);
}
