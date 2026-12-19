import { useSyncExternalStore } from 'react';
import type { AroundNavHandler, BaseLocationHook } from 'wouter';
import { navigate } from 'wouter/use-browser-location';

import { suppressTransitionsUntilPainted } from '@/lib/platform/viewTransition';

import { navigateWithTransition } from './navigation';
import { pageFor, pages, preloadPage } from './pages';

const LOCATION_EVENTS = ['popstate', 'pushState', 'replaceState', 'hashchange'];
const locationListeners = new Set<() => void>();
let shownPath = window.location.pathname;
let pendingPath = shownPath;

function showLoadedPath() {
  const path = window.location.pathname;
  if (path === pendingPath) return;
  pendingPath = path;
  const show = () => {
    if (pendingPath !== path) return;
    shownPath = path;
    locationListeners.forEach((listener) => listener());
  };
  if (pageFor(path).isLoaded()) show();
  else
    void preloadPage(path)
      .catch(() => {})
      .then(show);
}

function subscribeToLoadedPath(listener: () => void) {
  if (locationListeners.size === 0)
    LOCATION_EVENTS.forEach((event) => addEventListener(event, showLoadedPath));
  locationListeners.add(listener);
  showLoadedPath();
  return () => {
    locationListeners.delete(listener);
    if (locationListeners.size === 0)
      LOCATION_EVENTS.forEach((event) =>
        removeEventListener(event, showLoadedPath)
      );
  };
}

export const useLoadedLocation: BaseLocationHook = () => [
  useSyncExternalStore(subscribeToLoadedPath, () => shownPath),
  navigate
];

export function prefetchOnIntent(event: Event): void {
  const link =
    event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin)
    return;
  const page = pages[link.pathname as keyof typeof pages];
  if (page && !page.isLoaded()) void page.load().catch(() => {});
}

let navigationId = 0;
export const navigateWithLoadedPage: AroundNavHandler = (
  navigate,
  to,
  options
) => {
  const id = ++navigationId;
  const origin = window.location.href;
  suppressTransitionsUntilPainted();
  const path = new URL(to, window.location.href).pathname;
  // Keep the current page visible while the destination's JS and CSS load.
  void preloadPage(path)
    .catch(() => {})
    .then(() => {
      if (id === navigationId && window.location.href === origin)
        navigateWithTransition(navigate, to, options);
    });
};
