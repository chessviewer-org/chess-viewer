import { useSyncExternalStore } from 'react';

import { logger } from '@/lib/platform/logger';

import type { Catalog } from './catalog';
import { type LanguageCode, readLanguage, storeLanguage } from './languages';
import { loadPageTexts, wantLanguage } from './pageText';
import { languageCode, setCatalog } from './translate';

const CATALOGS: Record<Exclude<LanguageCode, 'en'>, () => Promise<Catalog>> = {
  ar: () => import('./catalogs/ar').then(({ catalog }) => catalog),
  az: () => import('./catalogs/az').then(({ catalog }) => catalog),
  de: () => import('./catalogs/de').then(({ catalog }) => catalog),
  fr: () => import('./catalogs/fr').then(({ catalog }) => catalog),
  ru: () => import('./catalogs/ru').then(({ catalog }) => catalog),
  tr: () => import('./catalogs/tr').then(({ catalog }) => catalog)
};

const FONT_WAIT_MS = 1000;

const listeners = new Set<() => void>();
let requested = 0;

async function loadCyrillic() {
  await Promise.race([
    document.fonts.load('1em "Inter Variable"', 'Ж').catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS))
  ]);
}

async function showLanguage(code: LanguageCode): Promise<boolean> {
  requested += 1;
  const request = requested;
  let catalog: Catalog | null;
  try {
    [catalog] = await Promise.all([
      code === 'en' ? null : CATALOGS[code](),
      loadPageTexts(code),
      code === 'ru' ? loadCyrillic() : null
    ]);
  } catch (error: unknown) {
    if (request === requested) wantLanguage(languageCode());
    throw error;
  }
  if (request !== requested) return false;
  setCatalog(code, catalog);
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  return true;
}

export async function loadLanguage(): Promise<void> {
  const code = readLanguage();
  if (code === 'en') return;
  try {
    await showLanguage(code);
  } catch (error: unknown) {
    logger.error(`The ${code} translation could not be loaded:`, error);
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  }
}

export async function switchLanguage(code: LanguageCode): Promise<boolean> {
  try {
    if (!(await showLanguage(code))) return true;
  } catch (error: unknown) {
    logger.error(`The ${code} translation could not be loaded:`, error);
    return false;
  }
  storeLanguage(code);
  listeners.forEach((listener) => listener());
  return true;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useLanguage = () => useSyncExternalStore(subscribe, languageCode);
