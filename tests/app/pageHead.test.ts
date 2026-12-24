import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  SITE_NAME,
  SITE_URL,
  TITLE_SEPARATOR
} from '@/config/seo/seoBase';
import { Seo } from '@/ui/Seo';

import { cleanup, render } from '@tests/support/domEnvironment';

afterEach(() => {
  cleanup();
  document.head.querySelectorAll('meta, link, script').forEach((node) => {
    node.remove();
  });
});

const meta = (key: string) =>
  [...document.head.querySelectorAll('meta')]
    .filter((node) =>
      [node.getAttribute('name'), node.getAttribute('property')].includes(key)
    )
    .map((node) => node.getAttribute('content'));
const canonical = () =>
  [...document.head.querySelectorAll('link')].map((node) => [
    node.getAttribute('rel'),
    node.getAttribute('href')
  ]);
const schemas = () =>
  [...document.head.querySelectorAll('script')].map((node) => node.textContent);

describe('what a page tells search engines', () => {
  test('is complete with nothing but defaults', () => {
    render(h(Seo, {}));
    assert.equal(document.title, SITE_NAME);
    assert.deepEqual(meta('description'), [DEFAULT_DESCRIPTION]);
    assert.deepEqual(meta('robots'), ['index, follow']);
    for (const image of ['og:image', 'twitter:image'])
      assert.deepEqual(meta(image), [DEFAULT_OG_IMAGE]);
    for (const alt of ['og:image:alt', 'twitter:image:alt'])
      assert.deepEqual(meta(alt), [DEFAULT_OG_IMAGE_ALT]);
    assert.deepEqual(meta('og:image:width'), ['1200']);
    assert.deepEqual(meta('og:image:height'), ['630']);
    assert.deepEqual(meta('og:url'), []);
    assert.deepEqual(canonical(), []);
    assert.deepEqual(schemas(), []);
  });

  test('names the page and its one address', () => {
    render(
      h(Seo, {
        name: 'Export',
        description: 'About',
        path: '/export',
        noindex: true
      })
    );
    const title = `Export${TITLE_SEPARATOR}${SITE_NAME}`;
    assert.equal(document.title, title);
    for (const key of ['og:title', 'twitter:title'])
      assert.deepEqual(meta(key), [title]);
    for (const key of ['description', 'og:description', 'twitter:description'])
      assert.deepEqual(meta(key), ['About']);
    assert.deepEqual(meta('robots'), ['noindex, follow']);
    assert.deepEqual(meta('og:url'), [`${SITE_URL}/export`]);
    assert.deepEqual(canonical(), [['canonical', `${SITE_URL}/export`]]);
  });

  test('replaces what the page before it said', () => {
    render(h(Seo, { path: '/a', schema: [{ a: 1 }, { b: '</script>' }] }));
    assert.deepEqual(schemas(), [
      '{"a":1}',
      String.raw`{"b":"\u003c/script>"}`
    ]);
    cleanup();
    render(h(Seo, { image: '/own.png', schema: { c: 3 } }));
    assert.deepEqual(schemas(), ['{"c":3}']);
    assert.deepEqual(canonical(), []);
    assert.deepEqual(meta('og:url'), []);
    assert.deepEqual(meta('og:image'), ['/own.png']);
    for (const gone of [
      'og:image:width',
      'og:image:height',
      'og:image:alt',
      'twitter:image:alt'
    ])
      assert.deepEqual(meta(gone), []);
    assert.equal(meta('robots').length, 1);
  });
});
