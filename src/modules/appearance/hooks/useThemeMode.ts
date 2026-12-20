import { useCallback, useEffect, useState } from 'react';

import { logger } from '@/lib/platform/logger';
import {
  isThemeModePreference,
  readThemeModePreference,
  THEME_MODE_CHANGE_EVENT,
  THEME_MODE_STORAGE_KEY,
  type ThemeModePreference
} from '@/lib/preferences/themeMode';
import { hydrateFromSync } from '@/modules/auth/storage/syncHydration';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

export function useThemeMode(): [
  ThemeModePreference,
  (next: ThemeModePreference) => void
] {
  const [preference, setPreference] = useState<ThemeModePreference>(() =>
    readThemeModePreference()
  );

  useEffect(() => {
    const sync = () => setPreference(readThemeModePreference());
    window.addEventListener(THEME_MODE_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(THEME_MODE_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const select = useCallback((next: ThemeModePreference) => {
    setPreference(next);
    try {
      const value = JSON.stringify(next);
      window.localStorage.setItem(THEME_MODE_STORAGE_KEY, value);
      void syncStorage.set(THEME_MODE_STORAGE_KEY, value);
      window.dispatchEvent(new Event(THEME_MODE_CHANGE_EVENT));
    } catch (err) {
      logger.error('Failed to save theme mode:', err);
    }
  }, []);

  return [preference, select];
}

export function useThemeModeSync(): void {
  useEffect(() => {
    let cancelled = false;
    void hydrateFromSync(
      THEME_MODE_STORAGE_KEY,
      (decoded) => {
        if (!isThemeModePreference(decoded)) return;
        const current = window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
        const next = JSON.stringify(decoded);
        if (current !== next) {
          window.localStorage.setItem(THEME_MODE_STORAGE_KEY, next);
          window.dispatchEvent(new Event(THEME_MODE_CHANGE_EVENT));
        }
      },
      () => cancelled,
      'theme mode'
    );
    return () => {
      cancelled = true;
    };
  }, []);
}
