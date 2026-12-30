import { reportStorageFailure } from './storageHealth';

interface BrowserStorage {
  get(key: string): string | null;
  set(key: string, value: string): boolean;
  remove(key: string): void;
}

function guard(
  open: () => Storage,
  onFailure?: (context: string, error: unknown) => void
): BrowserStorage {
  return {
    get(key) {
      try {
        return open().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        open().setItem(key, value);
        return true;
      } catch (error) {
        onFailure?.(`Could not save ${key}`, error);
        return false;
      }
    },
    remove(key) {
      try {
        open().removeItem(key);
      } catch (error) {
        onFailure?.(`Could not remove ${key}`, error);
      }
    }
  };
}

export const localStore = guard(() => localStorage, reportStorageFailure);
export const tabStore = guard(() => sessionStorage);
