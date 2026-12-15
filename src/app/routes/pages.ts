import { pageModule } from './pageModule';

export const pages = {
  '/': pageModule(() => import('@/pages/HomePage/HomePage')),
  '/fairy-chess': pageModule(
    () => import('@/pages/FairyChessPage/FairyChessPage')
  ),
  '/about': pageModule(() => import('@/pages/AboutPage/AboutPage')),
  '/docs': pageModule(() => import('@/pages/DocsPage/DocsPage')),
  '/export': pageModule(() => import('@/pages/ExportPage/ExportPage')),
  '/settings': pageModule(() => import('@/pages/SettingsPage/SettingsPage')),
  '/fen-history': pageModule(
    () => import('@/pages/FENHistoryPage/FENHistoryPage')
  ),
  '/advanced-fen': pageModule(
    () => import('@/pages/AdvancedFENInputPage/AdvancedFENInputPage')
  ),
  '/latex': pageModule(() => import('@/pages/LatexPage/LatexPage')),
  '/auth/sign-in': pageModule(() => import('@/pages/AuthPages/SignInPage')),
  '/auth/sign-up': pageModule(() => import('@/pages/AuthPages/SignUpPage')),
  '/auth/forgot-password': pageModule(
    () => import('@/pages/AuthPages/ForgotPasswordPage')
  ),
  '/auth/reset-password': pageModule(
    () => import('@/pages/AuthPages/ResetPasswordPage')
  ),
  '/auth/mfa': pageModule(() => import('@/pages/AuthPages/MfaChallengePage'))
};
export const notFound = pageModule(() => import('@/pages/NotFoundPage'));

export function pageFor(path: string) {
  return pages[path as keyof typeof pages] ?? notFound;
}

export function preloadPage(path: string): Promise<void> {
  return pageFor(path).load();
}
