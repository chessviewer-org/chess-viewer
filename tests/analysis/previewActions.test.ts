import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { parseFEN, STARTING_FEN } from 'problemist';
import { createElement as h } from 'react';

import { getCachedPieceStyle } from '@/lib/pieces/pieceLoader';
import { SendToLatexButton } from '@/modules/analysis/components/SendToLatexButton';
import { MiniBoard } from '@/modules/analysis/preview/MiniBoard';
import {
  consumeStagedPositions,
  LATEX_SOLUTION_LIMIT
} from '@/modules/latex/latexHandoff';

import { waitFor } from '@tests/support/appHarness';
import {
  cleanup,
  render,
  screen,
  user,
  visitPath
} from '@tests/support/domEnvironment';

describe('sending an analysis to the LaTeX studio', () => {
  let notices: string[][] = [];

  beforeEach(() => {
    notices = [];
    sessionStorage.clear();
    visitPath('/');
  });
  afterEach(cleanup);

  function mount(solution: string, disabled = false) {
    render(
      h(SendToLatexButton, {
        fen: STARTING_FEN,
        flipped: true,
        caption: 'Mate in 2',
        solution,
        disabled,
        onNotify: (message: string, type?: string) =>
          notices.push([type ?? '', message])
      })
    );
    return screen.getByRole('button', {
      name: 'Send analysis to LaTeX solution'
    });
  }

  test('needs a solution', () => {
    assert.equal(mount('  ').disabled, true);
    cleanup();
    assert.equal(mount('1.Qh5#', true).disabled, true);
    cleanup();
    assert.equal(mount('1.Qh5#').disabled, false);
  });

  test('hands the position over and opens the studio', () => {
    const longest = 'x'.repeat(LATEX_SOLUTION_LIMIT);
    user.click(mount(longest));
    assert.equal(window.location.pathname, '/latex');
    assert.deepEqual(consumeStagedPositions(), [
      {
        fen: STARTING_FEN,
        flipped: true,
        caption: 'Mate in 2',
        solution: longest
      }
    ]);
    assert.deepEqual(notices, []);
  });

  test('refuses a solution that does not fit', () => {
    user.click(mount('x'.repeat(LATEX_SOLUTION_LIMIT + 1)));
    assert.equal(window.location.pathname, '/');
    assert.deepEqual(consumeStagedPositions(), []);
    assert.deepEqual(notices, [
      [
        'error',
        'This analysis exceeds the 2000-character solution limit. Reduce the number of lines before sending.'
      ]
    ]);
  });

  test('says when the browser cannot hold the position', (t) => {
    t.mock.method(sessionStorage, 'setItem', () => {
      throw new Error('denied');
    });
    user.click(mount('1.Qh5#'));
    assert.equal(window.location.pathname, '/');
    assert.deepEqual(notices, [
      [
        'error',
        'Could not transfer the analysis. Browser storage is unavailable.'
      ]
    ]);
  });
});

describe('move preview board', () => {
  afterEach(cleanup);

  const KINGS = { wK: 'wK', bK: 'bK' };
  const pieceNamed = (href: string) =>
    Object.entries(getCachedPieceStyle('cburnett', KINGS)).find(
      ([, image]) => image.src === href
    )?.[0];

  async function pieces(flipped: boolean) {
    const { container } = render(
      h(MiniBoard, {
        move: {
          text: '1.Ka1',
          board: parseFEN('k7/8/8/8/8/8/8/6K1 w - - 0 1')
        },
        pieceStyle: 'cburnett',
        lightSquare: '#ffffff',
        darkSquare: '#000000',
        flipped
      })
    );
    const drawn = () =>
      container
        .querySelectorAll('image')
        .filter((image) => image.hasAttribute('href'))
        .map((image) => [
          Number(image.getAttribute('x')),
          Number(image.getAttribute('y')),
          pieceNamed(image.getAttribute('href')!)
        ]);
    await waitFor(() => drawn().length === 2, 'both kings');
    return drawn();
  }

  test('draws the pieces from White and from Black', async () => {
    assert.deepEqual(await pieces(false), [
      [0, 0, 'bK'],
      [6, 7, 'wK']
    ]);
    cleanup();
    assert.deepEqual(await pieces(true), [
      [1, 0, 'wK'],
      [7, 7, 'bK']
    ]);
  });
});
