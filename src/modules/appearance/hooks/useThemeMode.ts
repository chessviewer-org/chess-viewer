import { useEffect } from 'react';

import {
  isThemeModePreference,
  readThemeModePreference,
  THEME_MODE_CHANGE_EVENT,
  THEME_MODE_STORAGE_KEY
} from '@/lib/preferences/themeMode';

import { syncFromCloud, usePreferenceSetting } from './usePreferenceSetting';

export function useThemeMode() {
  return usePreferenceSetting(
    THEME_MODE_STORAGE_KEY,
    THEME_MODE_CHANGE_EVENT,
    readThemeModePreference
  );
}

export function useThemeModeSync(): void {
  useEffect(
    () =>
      syncFromCloud(
        THEME_MODE_STORAGE_KEY,
        THEME_MODE_CHANGE_EVENT,
        isThemeModePreference
      ),
    []
  );
}
