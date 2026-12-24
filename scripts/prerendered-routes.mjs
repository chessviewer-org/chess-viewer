import { DOC_CHAPTERS } from '../src/config/docsChapters.ts';

export const PRERENDERED_ROUTES = [
  '/',
  '/fairy-chess',
  '/advanced-fen',
  '/latex',
  '/about',
  '/docs',
  ...DOC_CHAPTERS.map((chapter) => `/docs/${chapter}`),
  '/fen-history',
  '/export',
  '/settings',
  '/auth/sign-in',
  '/auth/sign-up',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/mfa',
  '/404'
];
