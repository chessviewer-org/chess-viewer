import { pageText, type Translated } from '@/lib/language/pageText';

import type { aboutText as english } from './content/en';

export type AboutText = Translated<typeof english>;

export const aboutText = pageText<AboutText>({
  ar: () => import('./content/ar').then((module) => module.aboutText),
  az: () => import('./content/az').then((module) => module.aboutText),
  de: () => import('./content/de').then((module) => module.aboutText),
  en: () => import('./content/en').then((module) => module.aboutText),
  fr: () => import('./content/fr').then((module) => module.aboutText),
  ru: () => import('./content/ru').then((module) => module.aboutText),
  tr: () => import('./content/tr').then((module) => module.aboutText)
});
