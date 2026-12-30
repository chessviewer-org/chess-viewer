import { localStore } from '@/lib/platform/browserStorage';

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
  const stored = localStore.get(LANGUAGE_STORAGE_KEY);
  return LANGUAGES.find(({ code }) => code === stored)?.code ?? 'en';
}

export function storeLanguage(code: LanguageCode): void {
  localStore.set(LANGUAGE_STORAGE_KEY, code);
}
