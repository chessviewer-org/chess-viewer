import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { CodePage } from '@/views/latex/components/PreviewPanel/CodePage';

import { cleanup, render } from '@tests/support/domEnvironment';

describe('generated LaTeX source page', () => {
  afterEach(cleanup);

  test('numbers the lines and marks each token without losing text', () => {
    const lines = [
      { number: 9, text: '\\usepackage[paper=a4]{geometry}' },
      { number: 10, text: '' },
      { number: 11, text: '% 100\\% done' }
    ];
    const { container } = render(h(CodePage, { lines, gutter: 3 }));
    const rows = container.querySelectorAll('.codeLine');
    assert.deepEqual(
      rows.map((row) => row.querySelector('.lineNumber')!.textContent),
      ['9', '10', '11']
    );
    assert.deepEqual(
      rows.map((row) => row.querySelector('.lineText')!.textContent),
      lines.map(({ text }) => text)
    );
    assert.deepEqual(
      rows[0]!
        .querySelectorAll('[data-token]')
        .map((token) => [token.getAttribute('data-token'), token.textContent]),
      [
        ['command', '\\usepackage'],
        ['bracket', '['],
        ['key', 'paper'],
        ['text', '=a4'],
        ['bracket', ']'],
        ['bracket', '{'],
        ['text', 'geometry'],
        ['bracket', '}']
      ]
    );
    const source = container.querySelector('pre')!;
    assert.equal(source.getAttribute('tabindex'), '0');
    assert.equal(source.getAttribute('aria-label'), 'Generated LaTeX source');
  });
});
