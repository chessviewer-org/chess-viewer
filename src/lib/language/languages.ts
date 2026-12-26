import { reportStorageFailure } from '@/lib/platform/storageHealth';

const LANGUAGE_STORAGE_KEY = 'cv_language';

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'az', name: 'Azərbaycanca' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'ru', name: 'Русский' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'ar', name: 'العربية' }
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export function readLanguage(): LanguageCode {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return LANGUAGES.find(({ code }) => code === stored)?.code ?? 'en';
  } catch {
    return 'en';
  }
}

export function storeLanguage(code: LanguageCode): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch (error: unknown) {
    reportStorageFailure('The language could not be saved', error);
  }
}
