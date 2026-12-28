import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';
import { createElement as h } from 'react';

import { pages, preloadPage } from '@/app/routes/pages';
import {
  COLOR_VISION_CHANGE_EVENT,
  COLOR_VISION_STORAGE_KEY
} from '@/lib/preferences/colorVision';
import {
  CONTRAST_CHANGE_EVENT,
  CONTRAST_STORAGE_KEY
} from '@/lib/preferences/contrastPreference';
import { changeAddress } from '@/lib/routing/address';
import { AuthContext } from '@/modules/auth/core/context';

import {
  resetBrowser,
  settle,
  signedOut,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, render, visitPath } from '@tests/support/domEnvironment';
import { stubProperty } from '@tests/support/globals';

const { App } = await import('@/app/App');
const { navigateWithLoadedPage, prefetchOnIntent } =
  await import('@/app/routes/loadedLocation');

const html = document.documentElement;

async function start(path: string) {
  visitPath(path);
  await preloadPage(path);
  render(h(AuthContext.Provider, { value: signedOut }, h(App, null)));
  await settle();
}

const heading = () => document.querySelector('main h1')?.textContent;

function storageEvent(key: string) {
  const event = new Event('storage');
  stubProperty(event, 'key', key);
  window.dispatchEvent(event);
}

describe('application root', () => {
  beforeEach(resetBrowser);
  afterEach(() => {
    cleanup();
    html.removeAttribute('data-contrast');
    html.style.removeProperty('filter');
  });

  test('marks the document ready and applies saved accessibility settings', async () => {
    localStorage.setItem(CONTRAST_STORAGE_KEY, '"high"');
    localStorage.setItem(COLOR_VISION_STORAGE_KEY, '"protanopia"');
    await start('/auth/forgot-password');
    assert.equal(html.classList.contains('app-ready'), true);
    assert.equal(html.getAttribute('data-contrast'), 'high');
    assert.equal(html.style.filter, 'url(#cv-cvd-protanopia)');
    assert.equal(heading(), 'Reset your password');
  });

  test('follows setting changes from this tab and from another tab', async () => {
    await start('/auth/forgot-password');
    assert.equal(html.getAttribute('data-contrast'), null);
    localStorage.setItem(CONTRAST_STORAGE_KEY, '"high"');
    storageEvent('unrelated');
    assert.equal(html.getAttribute('data-contrast'), null);
    storageEvent(CONTRAST_STORAGE_KEY);
    assert.equal(html.getAttribute('data-contrast'), 'high');
    localStorage.setItem(CONTRAST_STORAGE_KEY, '"normal"');
    window.dispatchEvent(new Event(CONTRAST_CHANGE_EVENT));
    assert.equal(html.getAttribute('data-contrast'), null);

    localStorage.setItem(COLOR_VISION_STORAGE_KEY, '"tritanopia"');
    storageEvent('unrelated');
    assert.equal(html.style.filter, undefined);
    storageEvent(COLOR_VISION_STORAGE_KEY);
    assert.equal(html.style.filter, 'url(#cv-cvd-tritanopia)');
    localStorage.setItem(COLOR_VISION_STORAGE_KEY, '"none"');
    window.dispatchEvent(new Event(COLOR_VISION_CHANGE_EVENT));
    assert.equal(html.style.filter, undefined);
  });

  test('keeps the current page until the next one has loaded', async (t) => {
    await start('/auth/forgot-password');
    let finish = () => {};
    let loaded = false;
    const page = pages['/auth/sign-up'];
    const load = page.load.bind(page);
    t.mock.method(page, 'isLoaded', () => loaded);
    t.mock.method(
      page,
      'load',
      () =>
        new Promise<void>((resolve) => {
          finish = () => {
            loaded = true;
            void load().then(resolve);
          };
        })
    );
    changeAddress('/auth/sign-up');
    await settle();
    assert.equal(heading(), 'Reset your password');
    finish();
    await waitFor(() => heading() !== 'Reset your password', 'the next page');
    assert.equal(heading(), 'Create your account');
  });
});

describe('navigation that waits for the page', () => {
  beforeEach(resetBrowser);

  const openedPaths = (t: TestContext) => {
    const opened: string[] = [];
    const push = window.history.pushState.bind(window.history);
    t.mock.method(
      window.history,
      'pushState',
      (state: unknown, title: string, url: string) => {
        opened.push(url);
        push(state, title, url);
      }
    );
    return opened;
  };

  test('only the latest requested page is opened', async (t) => {
    visitPath('/auth/sign-in');
    const opened = openedPaths(t);
    navigateWithLoadedPage('/auth/sign-up');
    navigateWithLoadedPage('/auth/forgot-password');
    await waitFor(() => opened.length > 0, 'the navigation');
    await settle(50);
    assert.deepEqual(opened, ['/auth/forgot-password']);
  });

  test('a navigation is dropped when the address changed meanwhile', async (t) => {
    visitPath('/auth/sign-in');
    const opened = openedPaths(t);
    navigateWithLoadedPage('/auth/sign-up');
    visitPath('/auth/forgot-password');
    await settle(50);
    assert.deepEqual(opened, []);
  });

  test('pointing at an internal link loads its page', (t) => {
    const loads: string[] = [];
    for (const path of ['/docs', '/about'] as const) {
      t.mock.method(pages[path], 'isLoaded', () => path === '/about');
      t.mock.method(pages[path], 'load', () => {
        loads.push(path);
        return Promise.resolve();
      });
    }
    const point = (origin: string, pathname: string) => {
      const link = document.createElement('a');
      link.setAttribute('href', pathname);
      Object.assign(link, { origin, pathname });
      const label = link.appendChild(document.createElement('span'));
      const event = new Event('pointerover');
      stubProperty(event, 'target', label);
      prefetchOnIntent(event);
    };
    point('https://evil.test', '/docs');
    point(location.origin, '/unknown');
    point(location.origin, '/about');
    assert.deepEqual(loads, []);
    point(location.origin, '/docs');
    assert.deepEqual(loads, ['/docs']);
  });
});
