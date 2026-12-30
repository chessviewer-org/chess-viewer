import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { PaperBoard } from '@/views/latex/components/PaperBoard/PaperBoard';

import { cleanup, layout, render } from '@tests/support/domEnvironment';

afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const MARKS = {
  squares: 'e4',
  rings: '',
  arrows: 'e2-e4',
  squareColor: '#ff0000',
  ringColor: '#00ff00',
  arrowColor: '#0000ff'
};

async function paper(
  props: Partial<Parameters<typeof PaperBoard>[0]> & {
    latexPackage: 'skak' | 'chessboard' | 'diagram';
  }
) {
  const view = render(
    h(
      BoardAppearanceProvider,
      null,
      h(PaperBoard, {
        fen: LOYD,
        flipped: false,
        showCoords: true,
        alt: 'Diagram 1',
        ...MARKS,
        ...props
      })
    )
  );
  const image = () => view.container.querySelector('img');
  assert.equal(image()?.getAttribute('src'), null);
  layout(view.container.querySelector('img')!.parentElement!, {
    top: 0,
    left: 0,
    width: 333,
    height: 333
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  return {
    text: view.container.textContent,
    image: image(),
    svg: decodeURIComponent(image()?.getAttribute('src') ?? '')
  };
}

describe('PaperBoard', () => {
  test('sizes the preview to its column and flips the coordinates with the board', async () => {
    const { text, image, svg } = await paper({
      latexPackage: 'chessboard',
      flipped: true
    });
    assert.equal(text, '12345678hgfedcba');
    assert.equal(image!.getAttribute('width'), '332');
    assert.equal(image!.getAttribute('alt'), 'Diagram 1');
    assert.match(svg, /^data:image\/svg\+xml;charset=utf-8,<svg/);
    assert.match(svg, /#ff0000/i);
  });

  test('the problem package prints no coordinates and no marks', async () => {
    const { text, svg } = await paper({ latexPackage: 'diagram' });
    assert.equal(text, '');
    assert.doesNotMatch(svg, /#ff0000/i);
  });

  test('a plain thumbnail drops coordinates and marks', async () => {
    const { text, svg } = await paper({
      latexPackage: 'chessboard',
      plain: true
    });
    assert.equal(text, '');
    assert.doesNotMatch(svg, /#ff0000/i);
  });

  test('an unreadable position says so instead of drawing a board', async () => {
    const { text, image } = await paper({
      latexPackage: 'skak',
      fen: 'garbage'
    });
    assert.equal(text, '87654321Invalid FENabcdefgh');
    assert.equal(image, null);
  });
});
