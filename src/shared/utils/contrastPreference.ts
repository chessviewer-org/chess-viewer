import { readPreference } from './preferenceStorage';

export type ContrastPreference = 'normal' | 'high';

const DEFAULT_CONTRAST: ContrastPreference = 'normal';

export const CONTRAST_STORAGE_KEY = 'cv_contrast';
export const CONTRAST_CHANGE_EVENT = 'cv-contrast-change';

export function isContrastPreference(
  value: unknown
): value is ContrastPreference {
  return value === 'normal' || value === 'high';
}

export function readContrastPreference(): ContrastPreference {
  return readPreference(
    CONTRAST_STORAGE_KEY,
    isContrastPreference,
    DEFAULT_CONTRAST
  );
}

export function applyContrast(preference: ContrastPreference): void {
  const root = document.documentElement;
  if (preference === 'high') {
    root.setAttribute('data-contrast', 'high');
  } else {
    root.removeAttribute('data-contrast');
  }
}
