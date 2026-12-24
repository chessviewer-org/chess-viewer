import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { DOC_CHAPTERS } from '@/config/docsChapters';
import { getRouteSeo } from '@/config/seo/seoRoutes';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

const ROUTES_MODULE = '@scripts/prerendered-routes.mjs';

beforeEach(resetBrowser);
afterEach(cleanup);

const chapterLinks = () =>
  screen.getByRole('navigation', { name: 'Documentation chapters' });
const currentChapter = () =>
  chapterLinks().querySelector('[aria-current="page"]')?.getAttribute('href');
const heading = () => document.querySelector('h1');
const canonical = () =>
  document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');

describe('handbook chapters', () => {
  test('the sidebar links to exactly the registered chapters', async () => {
    await visit('/docs');
    assert.deepEqual(
      [...chapterLinks().querySelectorAll('a')].map((link) =>
        link.getAttribute('href')
      ),
      ['/docs', ...DOC_CHAPTERS.map((chapter) => `/docs/${chapter}`)]
    );
  });

  for (const chapter of DOC_CHAPTERS)
    test(`/docs/${chapter} is a page with its own search entry`, async () => {
      const path = `/docs/${chapter}`;
      await visit(path);
      assert.equal(currentChapter(), path);
      assert.equal(document.title, `${getRouteSeo(path).name} • ChessViewer`);
      assert.notEqual(document.title, 'Page Not Found • ChessViewer');
      assert.equal(canonical(), `https://chessvision.org${path}`);
    });

  test('an address from before the chapters had pages still works', async () => {
    await visit('/docs?tab=latex');
    assert.equal(location.pathname + location.search, '/docs/latex');
    assert.equal(heading()?.textContent, 'LaTeX Studio');
  });

  test('an unknown tab shows the overview and an unknown page is missing', async () => {
    await visit('/docs?tab=nothing');
    assert.equal(heading()?.textContent, 'ChessViewer handbook');
    cleanup();
    await visit('/docs/nothing');
    assert.equal(heading()?.textContent, 'Page not found');
  });

  test('opening a chapter moves focus to its heading and keeps Docs marked', async () => {
    await visit('/docs/editor');
    user.click(chapterLinks().querySelector('a[href="/docs/latex"]')!);
    await settle();
    assert.equal(location.pathname, '/docs/latex');
    assert.equal(document.activeElement, heading());
    assert.equal(
      screen
        .getByRole('navigation', { name: 'Main navigation' })
        .querySelector('[aria-current="page"]')
        ?.getAttribute('href'),
      '/docs'
    );
  });
});

test('the sitemap lists exactly the prerendered pages open to search', async () => {
  const { PRERENDERED_ROUTES } = (await import(ROUTES_MODULE)) as {
    PRERENDERED_ROUTES: string[];
  };
  const listed = [
    ...readFileSync('public/sitemap.xml', 'utf8').matchAll(
      /<loc>https:\/\/chessvision\.org([^<]*)<\/loc>/g
    )
  ].map(([, path]) => path);
  assert.deepEqual(
    listed.sort(),
    PRERENDERED_ROUTES.filter((path) => !getRouteSeo(path).noindex).sort()
  );
});
