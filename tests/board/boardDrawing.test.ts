import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { createElement as h } from 'react';

import { MiniBoard } from '@/modules/analysis/preview/MiniBoard';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { DisplayOptions } from '@/modules/appearance/BoardStyle/DisplayOptions';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { BoardAnnouncements } from '@/modules/board/components/BoardAnnouncements';
import { BoardBackdrop } from '@/modules/board/components/BoardBackdrop';
import { InteractiveBoard } from '@/modules/board/components/InteractiveBoard';

import { waitFor } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const BOARD = parseFEN('k6R/8/8/8/8/8/8/K7 w - - 0 1');
const paths = () => [...document.querySelectorAll('path')];

function backdrop(props: object) {
  render(
    h(BoardBackdrop, {
      light: '#ffffff',
      dark: '#000000',
      hatched: false,
      ...props
    })
  );
}

describe('the squares behind the pieces', () => {
  test('are thirty-two dark ones, starting beside the corner', () => {
    backdrop({});
    const [dark] = paths();
    const squares = dark!.getAttribute('d')!.match(/M\d,\dh1v1h-1z/g)!;
    assert.equal(squares.length, 32);
    assert.equal(squares.join(''), dark!.getAttribute('d'));
    const places = squares.map((path) => path.slice(1, 4));
    assert.deepEqual(
      places,
      [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) =>
        (row % 2 ? [0, 2, 4, 6] : [1, 3, 5, 7]).map((col) => `${col},${row}`)
      )
    );
    assert.equal(dark!.getAttribute('fill'), '#000000');
    assert.equal(dark!.hasAttribute('shape-rendering'), false);
    assert.equal(
      document.querySelector('rect')!.getAttribute('fill'),
      '#ffffff'
    );
    cleanup();
    backdrop({ crispSquares: true });
    assert.equal(
      paths()[0]!.getAttribute('shape-rendering') ??
        paths()[0]!.getAttribute('shapeRendering'),
      'crispEdges'
    );
  });

  test('can be hatched from corner to corner', () => {
    backdrop({ hatched: true });
    const [clip, lines] = paths();
    assert.match(clip!.getAttribute('d')!, /^M1,0h1v1h-1z/);
    const sums = [
      ...lines!.getAttribute('d')!.matchAll(/M([\d.]+),0L0,([\d.]+)/g)
    ].map(([, x, y]) => [Number(x), Number(y)]);
    assert.equal(
      sums.every(([x, y]) => x === y),
      true
    );
    assert.equal(sums[0]![0], 0);
    assert.equal(Math.round(sums.at(-1)![0]! * 1000), 16_000);
    assert.equal(lines!.getAttribute('fill'), 'none');
  });
});

describe('the board and its small copy', () => {
  const image = (name: string) =>
    Object.assign(new Image(), { complete: true, src: `/${name}.svg` });
  const pieceImages = { bK: image('bK'), wK: image('wK'), wR: image('wR') };

  test('a hatched board separates pieces from the dark squares only', () => {
    const show = (hatched: boolean) => {
      render(
        h(InteractiveBoard, {
          board: BOARD,
          lightSquare: '#ffffff',
          darkSquare: '#000000',
          pieceImages,
          flipped: false,
          squarePattern: hatched ? 'hatched' : 'solid'
        })
      );
      const marked = [...document.querySelectorAll('[data-row]')]
        .filter(
          (square) =>
            square.closest('.halo') !== null && square.querySelector('img')
        )
        .map((square) => square.id);
      cleanup();
      return marked;
    };
    assert.deepEqual(show(false), []);
    assert.deepEqual(show(true), ['sq-0-7', 'sq-7-0']);
  });

  test('the small board turns its pieces with it', async () => {
    const show = async (flipped: boolean) => {
      render(
        h(MiniBoard, {
          move: { text: 'Ka1', board: BOARD },
          pieceStyle: 'cburnett',
          lightSquare: '#ffffff',
          darkSquare: '#000000',
          flipped
        })
      );
      const cells = () => [...document.querySelectorAll('image')];
      assert.equal(cells().length, 64);
      await waitFor(
        () => cells().some((cell) => cell.getAttribute('href')),
        'the pieces'
      );
      const shown = cells()
        .filter((cell) => cell.getAttribute('href'))
        .map((cell) => `${cell.getAttribute('x')},${cell.getAttribute('y')}`);
      cleanup();
      return shown;
    };
    assert.deepEqual(await show(false), ['0,0', '7,0', '0,7']);
    assert.deepEqual(await show(true), ['7,0', '0,7', '7,7']);
  });
});

test('what happens on the board is read out in full', () => {
  render(
    h(BoardAnnouncements, { description: 'Kings', announcement: 'Moved' })
  );
  const regions = [...document.querySelectorAll('[aria-live="polite"]')];
  assert.deepEqual(
    regions.map((region) => region.textContent),
    ['Kings', 'Moved']
  );
});

describe('the board colours', () => {
  function Reader() {
    const { lightSquare, darkSquare, applyTheme } = useBoardAppearance();
    return h(
      'button',
      { type: 'button', onClick: () => applyTheme('#112233', 'nonsense') },
      `${lightSquare} ${darkSquare}`
    );
  }
  const shown = () => screen.getByRole('button').textContent;

  test('are kept, and nonsense becomes the default', () => {
    render(h(BoardAppearanceProvider, null, h(Reader, null)));
    assert.equal(shown(), '#f0d9b5 #b58863');
    user.click(screen.getByRole('button'));
    assert.equal(shown(), '#112233 #b58863');
    cleanup();
    render(h(BoardAppearanceProvider, null, h(Reader, null)));
    assert.equal(shown(), '#112233 #b58863');
  });

  test('follow a change made in another tab', () => {
    render(h(BoardAppearanceProvider, null, h(Reader, null)));
    localStorage.setItem('chess-light-square', '"#445566"');
    localStorage.setItem('chess-dark-square', '"#000001"');
    actSync(() => {
      window.dispatchEvent(new Event('storage'));
    });
    assert.equal(shown(), '#445566 #000001');
  });
});

test('display options name themselves and offer every position when asked', () => {
  const base = {
    showCoords: true,
    setShowCoords: () => {},
    showThinFrame: false,
    setShowThinFrame: () => {}
  };
  const labels = () => document.body.textContent;
  render(h(DisplayOptions, base));
  assert.equal(labels(), 'Display OptionsShow CoordinatesBoard Frame');
  cleanup();
  render(h(DisplayOptions, { ...base, hideLabel: true, applyToAll: false }));
  assert.equal(labels(), 'Show CoordinatesBoard Frame');
  cleanup();
  const chosen: boolean[] = [];
  render(
    h(DisplayOptions, {
      ...base,
      hideLabel: true,
      applyToAll: false,
      setApplyToAll: (all: boolean) => void chosen.push(all)
    })
  );
  user.click(screen.getByLabelText('Apply to All Positions'));
  assert.deepEqual(chosen, [true]);
});
