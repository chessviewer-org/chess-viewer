import type { ComponentType } from 'react';

import { DOC_CHAPTERS } from '@/config/docsChapters';
import { pageModule } from '@/lib/platform/pageModule';
import { supabase } from '@/modules/auth/core/Supabase';
import { aboutText } from '@/views/about/aboutText';
import { handbook } from '@/views/docs/handbook';

type PageImport = () => Promise<{ default: ComponentType }>;

const page = (loader: PageImport, prepare?: () => Promise<unknown>) =>
  pageModule(() => loader().then((module) => module.default), prepare);

const historyCards = () =>
  supabase.auth.recovered
    .then(() => import('@/modules/history/store/historyUtils'))
    .then(({ preloadCards }) => preloadCards())
    .catch(() => {});

const docsPage = page(() => import('@/views/docs/DocsPage'), handbook.load);

export const pages = {
  ...Object.fromEntries(
    DOC_CHAPTERS.map((chapter) => [`/docs/${chapter}`, docsPage])
  ),
  '/': page(() => import('@/views/home/HomePage')),
  '/fairy-chess': page(() => import('@/views/fairy/FairyChessPage')),
  '/about': page(() => import('@/views/about/AboutPage'), aboutText.load),
  '/docs': docsPage,
  '/export': page(() => import('@/views/export/ExportPage')),
  '/settings': page(() => import('@/views/settings/SettingsPage')),
  '/fen-history': page(
    () => import('@/views/history/FenHistoryPage'),
    historyCards
  ),
  '/advanced-fen': page(
    () => import('@/views/advancedFen/AdvancedFenInputPage')
  ),
  '/latex': page(
    () => import('@/views/latex/LatexPage'),
    () =>
      import('@/views/latex/studioPanels').then(({ prepareStudio }) =>
        prepareStudio()
      )
  ),
  '/auth/sign-in': page(() => import('@/views/auth/SignInPage')),
  '/auth/sign-up': page(() => import('@/views/auth/SignUpPage')),
  '/auth/forgot-password': page(
    () => import('@/views/auth/ForgotPasswordPage')
  ),
  '/auth/reset-password': page(() => import('@/views/auth/ResetPasswordPage')),
  '/auth/mfa': page(() => import('@/views/auth/MfaChallengePage'))
};
export const notFound = page(() => import('@/views/notFound/NotFoundPage'));

export function pageFor(path: string) {
  const address = path.replace(/(.)\/+$/, '$1');
  return pages[address as keyof typeof pages] ?? notFound;
}

export function preloadPage(path: string): Promise<void> {
  return pageFor(path).load();
}
