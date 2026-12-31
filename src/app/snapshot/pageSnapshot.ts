import { readLanguage } from '@/lib/language/languages';
import { shownPanels } from '@/lib/platform/lazyPanel';
import { flushPendingWrites } from '@/lib/platform/pendingWrites';
import { SNAPSHOT_KEY, stateFingerprint } from '@/lib/utils/stateFingerprint';

import { serialize } from './snapshotDom';
import { cachePieceSvg } from './snapshotPieces';
import { snapshotStylesheets } from './snapshotStyles';

const SNAPSHOT_ID = 'root-snapshot';
const MAX_SNAPSHOT_LENGTH = 2_000_000;
const MAX_SHARED_SNAPSHOT_LENGTH = 512_000;

function currentBuild(): string | null {
  return (
    document.querySelector('script[type="module"][src]')?.getAttribute('src') ??
    null
  );
}

function isShownLanguageCurrent(): boolean {
  return (document.documentElement.lang || 'en') === readLanguage();
}

function writeSnapshot(storage: Storage, value: string | null): boolean {
  try {
    if (value === null) storage.removeItem(SNAPSHOT_KEY);
    else storage.setItem(SNAPSHOT_KEY, value);
    return true;
  } catch {
    return false;
  }
}

function currentState(): string | null {
  try {
    return stateFingerprint();
  } catch {
    return null;
  }
}

function saveSnapshot(root: HTMLElement, current: boolean) {
  flushPendingWrites();
  const build = currentBuild();
  const state = currentState();
  const snapshot =
    current && build && state && isShownLanguageCurrent()
      ? JSON.stringify({
          build,
          state,
          path: window.location.pathname + window.location.search,
          stylesheets: snapshotStylesheets(),
          panels: shownPanels(),
          ...serialize(root)
        })
      : '';
  const usable = snapshot.length > 0;
  const saved =
    usable &&
    snapshot.length <= MAX_SNAPSHOT_LENGTH &&
    writeSnapshot(sessionStorage, snapshot);
  if (!saved) writeSnapshot(sessionStorage, null);
  const shared =
    saved &&
    snapshot.length <= MAX_SHARED_SNAPSHOT_LENGTH &&
    writeSnapshot(localStorage, snapshot);
  if (!shared) writeSnapshot(localStorage, null);
}

export function snapshotPanels(): string[] {
  const { panels = '' } = document.getElementById(SNAPSHOT_ID)?.dataset ?? {};
  return panels.split(',');
}

function keepingPageHeight(update: () => void) {
  const { body, documentElement } = document;
  body.style.setProperty('min-height', `${documentElement.scrollHeight}px`);
  update();
  body.getBoundingClientRect();
  body.style.removeProperty('min-height');
}

export function restoreSnapshot(root: HTMLElement): boolean {
  const snapshot = document.getElementById(SNAPSHOT_ID);
  if (!snapshot) return false;
  keepingPageHeight(() => {
    root.replaceChildren(...snapshot.childNodes);
    snapshot.remove();
    document.documentElement.classList.remove('prerender-restored');
  });
  return true;
}

export function snapshotOnHide(root: HTMLElement) {
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) cachePieceSvg(entry.name);
  }).observe({ type: 'resource', buffered: true });
  let current = true;
  window.addEventListener('storage', (event) => {
    if (event.storageArea === localStorage && event.key !== SNAPSHOT_KEY)
      current = false;
  });
  const save = () => saveSnapshot(root, current);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
}
