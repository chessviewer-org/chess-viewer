import { DOC_CHAPTERS } from '@/config/docsChapters';
import { pageModule } from '@/lib/platform/pageModule';
import { aboutText } from '@/views/about/aboutText';
import { handbook } from '@/views/docs/handbook';

const docsPage = pageModule(() => import('@/views/docs/DocsPage'), handbook);

export const pages = {
  ...Object.fromEntries(
    DOC_CHAPTERS.map((chapter) => [`/docs/${chapter}`, docsPage])
  ),
  '/': pageModule(() => import('@/views/home/HomePage')),
  '/fairy-chess': pageModule(() => import('@/views/fairy/FairyChessPage')),
  '/about': pageModule(() => import('@/views/about/AboutPage'), aboutText),
  '/docs': docsPage,
  '/export': pageModule(() => import('@/views/export/ExportPage')),
  '/settings': pageModule(() => import('@/views/settings/SettingsPage')),
  '/fen-history': pageModule(() => import('@/views/history/FENHistoryPage')),
  '/advanced-fen': pageModule(
    () => import('@/views/advancedFen/AdvancedFENInputPage')
  ),
  '/latex': pageModule(() => import('@/views/latex/LatexPage')),
  '/auth/sign-in': pageModule(() => import('@/views/auth/SignInPage')),
  '/auth/sign-up': pageModule(() => import('@/views/auth/SignUpPage')),
  '/auth/forgot-password': pageModule(
    () => import('@/views/auth/ForgotPasswordPage')
  ),
  '/auth/reset-password': pageModule(
    () => import('@/views/auth/ResetPasswordPage')
  ),
  '/auth/mfa': pageModule(() => import('@/views/auth/MfaChallengePage'))
};
export const notFound = pageModule(() => import('@/views/notFound'));

export function pageFor(path: string) {
  const address = path.replace(/(.)\/+$/, '$1');
  return pages[address as keyof typeof pages] ?? notFound;
}

export function preloadPage(path: string): Promise<void> {
  return pageFor(path).load();
}
