import { hydrate, render } from 'preact';
import { StrictMode } from 'react';

import { syncAccountHistory } from '@/app/accountSync';
import { prefetchOnIntent } from '@/app/routes/loadedLocation';
import { preloadPage } from '@/app/routes/pages';
import {
  inlineDocumentPieces,
  restoreSnapshot,
  snapshotOnHide
} from '@/app/snapshot/pageSnapshot';
import { loadLanguage } from '@/lib/language/currentLanguage';
import { loadAnalyticsBeacon } from '@/lib/platform/analytics';
import { duringHydration } from '@/lib/platform/hydration';
import { logger } from '@/lib/platform/logger';
import { suppressTransitionsUntilPainted } from '@/lib/platform/viewTransition';
import { reportVisit } from '@/lib/platform/visitReport';
import { AuthProvider } from '@/modules/auth/core/AuthProvider';
import { supabase } from '@/modules/auth/core/Supabase';
import { ErrorBoundary, ErrorFallback } from '@/ui/ErrorBoundary';

import { App } from './app/App';

import '@/styles/main.scss';

function mountElement(): HTMLElement {
  const element = document.getElementById('root');
  if (!element)
    throw new Error('index.html must contain the #root mount element');
  return element;
}

const root = mountElement();
const app = (
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider onSignedIn={syncAccountHistory}>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>
);

const PRERENDER_MISMATCH = [
  'prerender-stale',
  'prerender-dirty',
  'prerender-restored'
];

const PRELOAD_RELOAD_KEY = 'cv_preload_reload';
const LATEX_FONT_WAIT_MS = 1000;

function readPreloadReload(): boolean {
  try {
    return sessionStorage.getItem(PRELOAD_RELOAD_KEY) !== null;
  } catch {
    return false;
  }
}

function writePreloadReload(pending: boolean) {
  try {
    if (pending) sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1');
    else sessionStorage.removeItem(PRELOAD_RELOAD_KEY);
  } catch {
    return;
  }
}

function showFatalError(error: unknown) {
  logger.error('ChessViewer failed to start:', error);
  document.documentElement.classList.remove(
    ...PRERENDER_MISMATCH,
    'latex-font-pending'
  );
  root.replaceChildren();
  render(<ErrorFallback error={error} />, root);
}

function canHydrate(): boolean {
  const { classList } = document.documentElement;
  return (
    root.hasChildNodes() &&
    !PRERENDER_MISMATCH.some((c) => classList.contains(c))
  );
}

async function prepareLatexFont() {
  const { classList } = document.documentElement;
  if (!classList.contains('latex-font-pending')) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      document.fonts.load('1em "Inter Variable"'),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, LATEX_FONT_WAIT_MS);
      })
    ]);
  } catch {
    // Allow the fallback font when the font file cannot be loaded.
  } finally {
    clearTimeout(timer);
    classList.remove('latex-font-pending');
  }
}

async function mount() {
  const path = window.location.pathname;
  const restoringStockfish =
    path === '/' &&
    document.querySelector(
      '#root-snapshot [data-analysis-panel]:not([hidden])'
    );
  const { recovered } = supabase.auth;
  await Promise.all([
    recovered,
    loadLanguage(),
    preloadPage(path).catch(() => {}),
    prepareLatexFont(),
    restoringStockfish &&
      import('@/modules/analysis/session/stockfish')
        .then(({ stockfishEvaluations }) => stockfishEvaluations.prefetch())
        .catch(() => {}),
    path === '/fen-history' &&
      recovered
        .then(() => import('@/modules/history/store/historyUtils'))
        .then(({ preloadCards }) => preloadCards())
        .catch(() => {})
  ]);
  inlineDocumentPieces();
  const restored = restoreSnapshot(root);
  const prerendered = !restored && canHydrate();
  document.documentElement.classList.remove(...PRERENDER_MISMATCH);
  suppressTransitionsUntilPainted();
  if (restored) hydrate(app, root);
  else if (prerendered) duringHydration(() => hydrate(app, root));
  else render(app, root);
  for (const event of ['pointerover', 'focusin', 'touchstart'])
    document.addEventListener(event, prefetchOnIntent, { passive: true });
  writePreloadReload(false);
}

mount().catch(showFatalError);

if (import.meta.env.PROD) {
  window.addEventListener('vite:preloadError', () => {
    if (readPreloadReload()) return;
    writePreloadReload(true);
    window.location.reload();
  });
  snapshotOnHide(root);
  loadAnalyticsBeacon();
  reportVisit();
}
