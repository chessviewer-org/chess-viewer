import { hydrate, render } from 'preact';
import { StrictMode } from 'react';

import { syncAccountHistory } from '@/app/accountSync';
import { prefetchOnIntent } from '@/app/routes/loadedLocation';
import { preloadPage } from '@/app/routes/pages';
import {
  restoreSnapshot,
  snapshotOnHide,
  snapshotPanels
} from '@/app/snapshot/pageSnapshot';
import { inlineDocumentPieces } from '@/app/snapshot/snapshotPieces';
import { loadLanguage } from '@/lib/language/currentLanguage';
import { loadAnalyticsBeacon } from '@/lib/platform/analytics';
import { tabStore } from '@/lib/platform/browserStorage';
import { duringHydration } from '@/lib/platform/hydration';
import { restorePanels } from '@/lib/platform/lazyPanel';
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

function showFatalError(error: unknown) {
  logger.error('ChessViewer failed to start:', error);
  document.documentElement.classList.remove(...PRERENDER_MISMATCH);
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

async function mount() {
  await Promise.all([
    supabase.auth.recovered,
    loadLanguage(),
    preloadPage(window.location.pathname)
      .then(() => restorePanels(snapshotPanels()))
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
  tabStore.remove(PRELOAD_RELOAD_KEY);
}

mount().catch(showFatalError);

if (import.meta.env.PROD) {
  window.addEventListener('vite:preloadError', () => {
    if (tabStore.get(PRELOAD_RELOAD_KEY)) return;
    if (tabStore.set(PRELOAD_RELOAD_KEY, '1')) window.location.reload();
  });
  snapshotOnHide(root);
  loadAnalyticsBeacon();
  reportVisit();
}
