import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { fillText, plainText } from '@/lib/utils/richText';
import { RichText } from '@/ui/RichText';

import { cleanup, render } from '@tests/support/domEnvironment';

afterEach(cleanup);

const show = (text: string, values = {}) =>
  render(h('p', null, h(RichText, { text, values }))).container.querySelector(
    'p'
  )!;

describe('rich text', () => {
  test('turns its marks into elements and leaves the rest alone', () => {
    const line = show(
      'Press [[Ctrl]] + [[Z]], type `*1`, or use **Save** * 2.'
    );
    assert.equal(line.textContent, 'Press Ctrl + Z, type *1, or use Save * 2.');
    assert.deepEqual(
      [...line.children].map((part) => [
        part.localName,
        part.textContent,
        part.getAttribute('dir')
      ]),
      [
        ['kbd', 'Ctrl', 'ltr'],
        ['kbd', 'Z', 'ltr'],
        ['code', '*1', 'ltr'],
        ['strong', 'Save', null]
      ]
    );
  });

  test('opens only other sites in a new tab', () => {
    const line = show(
      '[a](/docs) [b](/settings?tab=data) [c](/licenses/README.md) [d]({mail}) [e](https://x.test/a_(b)',
      { mail: 'mailto:a@x.test' }
    );
    assert.deepEqual(
      [...line.querySelectorAll('a')].map((link) => [
        link.textContent,
        link.getAttribute('href'),
        link.getAttribute('target'),
        link.getAttribute('rel')
      ]),
      [
        ['a', '/docs', null, null],
        ['b', '/settings?tab=data', null, null],
        ['c', '/licenses/README.md', null, null],
        ['d', 'mailto:a@x.test', null, null],
        ['e', 'https://x.test/a_(b', '_blank', 'noopener noreferrer']
      ]
    );
  });

  test('a value may bring its own link and an unknown one stays visible', () => {
    const line = show('By {name}, {other}', { name: '[me](https://x.test)' });
    assert.equal(line.textContent, 'By me, {other}');
    assert.equal(
      line.querySelector('a')!.getAttribute('href'),
      'https://x.test'
    );
    assert.equal(fillText('{n} of {n}', { n: 0 }), '0 of 0');
  });

  test('is searched without its marks', () => {
    assert.equal(
      plainText('**Copy** `x` with [[Ctrl]] in [the editor](/docs/editor)'),
      'Copy x with Ctrl in the editor'
    );
  });
});
