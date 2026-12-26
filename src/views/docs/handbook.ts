import { pageText, type Translated } from '@/lib/language/pageText';

import type { handbook as english } from './content/en';

export type Handbook = Translated<typeof english>;

export const handbook = pageText<Handbook>({
  ar: () => import('./content/ar').then((module) => module.handbook),
  az: () => import('./content/az').then((module) => module.handbook),
  de: () => import('./content/de').then((module) => module.handbook),
  en: () => import('./content/en').then((module) => module.handbook),
  fr: () => import('./content/fr').then((module) => module.handbook),
  ru: () => import('./content/ru').then((module) => module.handbook),
  tr: () => import('./content/tr').then((module) => module.handbook)
});
