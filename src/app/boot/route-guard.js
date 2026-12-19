import { isSnapshotStylesheet } from '@/app/snapshot/snapshotStyles';
import {
  ANALYSIS_RESUME_PREFIX,
  SNAPSHOT_KEY,
  stateFingerprint
} from '@/lib/utils/stateFingerprint';

(function () {
  const root = document.documentElement;
  if (/^\/latex\/?$/.test(window.location.pathname) && document.fonts)
    root.classList.add('latex-font-pending');
  const prerenderedRoute = root.getAttribute('data-prerendered-route');
  if (!prerenderedRoute) return;
  const hasSharedPosition = new URLSearchParams(
    window.location.hash.slice(1)
  ).has('position');

  function normalize(path) {
    return path.length > 1 ? path.replace(/\/+$/, '') : path;
  }

  const NOT_FOUND_ROUTE = '/404';
  const IGNORED_KEYS = new Set(['cv_sw_purged', 'cv_session_id', SNAPSHOT_KEY]);
  const BLOCKS_RENDER = 'blocking' in HTMLLinkElement.prototype;
  const EMPTY_VALUES = new Set(['', '[]', '{}', 'null']);

  function hasStoredState(storage) {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (
        key !== null &&
        !IGNORED_KEYS.has(key) &&
        !key.startsWith(ANALYSIS_RESUME_PREFIX) &&
        !EMPTY_VALUES.has(storage.getItem(key) ?? '')
      )
        return true;
    }
    return false;
  }

  function hasClientState() {
    try {
      return hasStoredState(localStorage) || hasStoredState(sessionStorage);
    } catch {
      return false;
    }
  }

  function parseSnapshot(raw, build, state) {
    if (!raw) return null;
    try {
      const snapshot = JSON.parse(raw);
      return snapshot &&
        typeof snapshot.html === 'string' &&
        snapshot.build === build &&
        snapshot.state === state &&
        snapshot.path === window.location.pathname + window.location.search
        ? snapshot
        : null;
    } catch {
      return null;
    }
  }

  function readSnapshot() {
    if (hasSharedPosition) return null;
    try {
      const tabSnapshot = sessionStorage.getItem(SNAPSHOT_KEY);
      const sharedSnapshot = localStorage.getItem(SNAPSHOT_KEY);
      if (!tabSnapshot && !sharedSnapshot) return null;
      const build = document
        .querySelector('script[type="module"][src]')
        ?.getAttribute('src');
      const state = stateFingerprint();
      return (
        parseSnapshot(tabSnapshot, build, state) ??
        parseSnapshot(sharedSnapshot, build, state)
      );
    } catch {
      return null;
    }
  }

  function guard() {
    const snapshot = readSnapshot();
    if (snapshot) {
      if (Array.isArray(snapshot.stylesheets)) {
        const pending = [];
        const loaded = new Set(
          Array.from(
            document.head.querySelectorAll('link[rel="stylesheet"]'),
            (link) => link.href
          )
        );
        for (const path of snapshot.stylesheets) {
          if (!isSnapshotStylesheet(path)) continue;
          const href = new URL(path, window.location.origin).href;
          if (loaded.has(href)) continue;
          loaded.add(href);
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = href;
          link.crossOrigin = '';
          if (BLOCKS_RENDER) link.setAttribute('blocking', 'render');
          pending.push(
            new Promise((resolve) => {
              link.onload = resolve;
              link.onerror = resolve;
            })
          );
          document.head.append(link);
        }
        if (pending.length > 0 && !BLOCKS_RENDER) {
          root.classList.add('prerender-pending-styles');
          void Promise.all(pending).then(() =>
            root.classList.remove('prerender-pending-styles')
          );
        }
      }
      const sources = document.createElement('script');
      sources.type = 'application/json';
      sources.id = 'cv-piece-sources';
      sources.textContent = JSON.stringify({ pieces: snapshot.pieces ?? {} });
      document.head.append(sources);
      const shell = document.createElement('div');
      shell.id = 'root-snapshot';
      shell.innerHTML = snapshot.html;
      document.body.prepend(shell);
      root.classList.add('prerender-restored');
    } else if (
      (prerenderedRoute !== NOT_FOUND_ROUTE &&
        normalize(prerenderedRoute) !== normalize(window.location.pathname)) ||
      window.location.search ||
      hasSharedPosition
    ) {
      root.classList.add('prerender-stale');
    } else if (hasClientState()) {
      root.classList.add('prerender-dirty');
    }
  }

  if (document.body) {
    guard();
  } else {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      observer.disconnect();
      guard();
    });
    observer.observe(root, { childList: true });
  }
})();
