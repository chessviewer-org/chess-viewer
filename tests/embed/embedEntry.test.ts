import assert from 'node:assert/strict';
import { test } from 'node:test';

import { visitPath } from '@tests/support/domEnvironment';

test('the page replaces its content with the board from its address', async () => {
  visitPath('/embed?fen=8/8/8/8/8/8/8/K6k&pieces=merida&orientation=black');
  document.body.replaceChildren(document.createElement('noscript'));
  await import('@/embed');
  const [link, ...others] = document.body.children;
  assert.deepEqual([link?.localName, others.length], ['a', 0]);
  assert.deepEqual(
    [...document.querySelectorAll('image')].map((image) => [
      image.getAttribute('href'),
      image.getAttribute('x'),
      image.getAttribute('y')
    ]),
    [
      ['/piece/merida/wK.svg', '7', '0'],
      ['/piece/merida/bK.svg', '0', '0']
    ]
  );
});
