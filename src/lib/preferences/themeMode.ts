import { localStore } from '@/lib/platform/browserStorage';

import { readPreference } from './preferenceStorage';

export type ThemeMode = 'light' | 'dark';

export type ThemeModePreference = ThemeMode | 'system';

const DEFAULT_THEME_MODE: ThemeModePreference = 'dark';

export const THEME_MODE_STORAGE_KEY = 'cv_theme_mode';

const LEGACY_THEME_KEY = 'chess-theme';

export const THEME_MODE_CHANGE_EVENT = 'cv-theme-mode-change';

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark';
}

export function isThemeModePreference(
  value: unknown
): value is ThemeModePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readStoredThemeMode(): ThemeModePreference | null {
  const legacy = localStore.get(LEGACY_THEME_KEY);
  return readPreference(
    THEME_MODE_STORAGE_KEY,
    isThemeModePreference,
    isThemeMode(legacy) ? legacy : null
  );
}

export function systemThemeMode(): ThemeMode {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function readThemeModePreference(): ThemeModePreference {
  return readStoredThemeMode() ?? DEFAULT_THEME_MODE;
}

export function isFollowingSystem(): boolean {
  return readStoredThemeMode() === 'system';
}

export function resolveThemeMode(preference: ThemeModePreference): ThemeMode {
  return preference === 'system' ? systemThemeMode() : preference;
}
