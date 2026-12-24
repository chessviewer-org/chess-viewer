import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { createElement as h } from 'react';

import type { BoardCell } from '@/lib/types';
import { MoveAnimation } from '@/modules/board/components/MoveAnimation';
import { MiniPreview } from '@/modules/board/MiniPreview/MiniPreview';
import { PiecePalette } from '@/modules/board/PiecePalette/PiecePalette';

import { settle } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const image = (name: string, ready = true) => {
  const picture = new Image();
  Object.defineProperties(picture, {
    src: { value: `/${name}.svg` },
    complete: { value: ready },
    naturalWidth: { value: ready ? 45 : 0 }
  });
  return picture;
};
const images = (...names: string[]) =>
  Object.fromEntries(names.map((name) => [name, image(name)]));

describe('the piece palette', () => {
  const entries = [
    { piece: 'K' as BoardCell, name: 'white king' },
    { piece: 'Q' as BoardCell, name: 'white queen' }
  ];
  const show = (props: object = {}) => {
    const picked: string[] = [];
    render(
      h(PiecePalette, {
        pieceImages: images('wK'),
        groups: [{ label: 'White', entries }],
        onSelect: (piece) => void picked.push(`click ${piece}`),
        onKeyboardPick: (piece) => void picked.push(`key ${piece}`),
        ...props
      })
    );
    return picked;
  };
  const piece = (name: string) =>
    screen.getByRole('button', { name: `Place ${name}` });

  test('picks by mouse and by key, each once', () => {
    const picked = show();
    user.click(piece('white king'));
    user.keyDown(piece('white king'), 'Enter');
    user.keyDown(piece('white king'), ' ');
    user.keyDown(piece('white king'), 'Tab');
    assert.deepEqual(picked, ['click K', 'key K', 'key K']);
  });

  test('a piece without its image cannot be picked', () => {
    const picked = show();
    assert.equal(piece('white king').disabled, false);
    assert.equal(piece('white queen').disabled, true);
    user.keyDown(piece('white queen'), 'Enter');
    assert.deepEqual(picked, []);
    assert.equal(
      piece('white king').querySelector('img')!.getAttribute('src'),
      '/wK.svg'
    );
    assert.equal(piece('white queen').querySelector('img') === null, true);
  });

  test('marks the piece in hand', () => {
    show({ selectedPiece: 'K' });
    assert.deepEqual(
      ['white king', 'white queen'].map((name) =>
        piece(name).getAttribute('aria-pressed')
      ),
      ['true', 'false']
    );
    assert.equal(piece('white king').classList.contains('selected'), true);
    assert.equal(piece('white queen').classList.contains('selected'), false);
  });

  test('lists both armies of six by default', () => {
    render(h(PiecePalette, { pieceImages: {} }));
    assert.deepEqual(
      screen
        .getAllByRole('group')
        .map((group) => [
          group.getAttribute('aria-label'),
          group.querySelectorAll('button').length
        ]),
      [
        ['White', 6],
        ['Black', 6]
      ]
    );
  });
});

describe('the small preview', () => {
  const FEN = 'k6R/8/8/8/8/8/8/K7 w - - 0 1';
  const show = (props: object = {}) => {
    render(
      h(MiniPreview, {
        fen: FEN,
        pieceImages: images('bK', 'wK', 'wR'),
        ...props
      })
    );
    const areas = [...document.querySelectorAll('img')].map((picture) => {
      const cell = picture.parentElement!;
      return `${cell.style.gridArea}${cell.classList.contains('halo') ? ' halo' : ''}`;
    });
    cleanup();
    return areas;
  };

  test('puts every piece on its square', () => {
    assert.deepEqual(show(), ['1 / 1', '1 / 8', '8 / 1']);
    assert.deepEqual(show({ pieceImages: images('wR') }), ['1 / 8']);
  });

  test('separates pieces on hatched squares', () => {
    localStorage.setItem('cv_square_pattern', '"hatched"');
    assert.deepEqual(show(), ['1 / 1', '1 / 8 halo', '8 / 1 halo']);
  });

  test('waits until every image has arrived', () => {
    const waiting = { piecesLoading: true };
    assert.equal(show(waiting).length, 3);
    assert.equal(
      show({
        ...waiting,
        pieceImages: { ...images('bK', 'wK'), wR: image('wR', false) }
      }).length,
      0
    );
  });

  test('says when there is no position to show', () => {
    render(h(MiniPreview, { fen: 'bad', pieceImages: {} }));
    assert.equal(document.body.textContent, 'Invalid FEN');
    cleanup();
    render(h(MiniPreview, { fen: FEN, pieceImages: {} }));
    assert.equal(document.body.textContent, '');
  });
});

describe('a played move', () => {
  const style = (element: Element, name: string) =>
    (element as HTMLElement).style.getPropertyValue(name);
  const show = async (flipped: boolean, path: number[]) => {
    const done: number[] = [];
    Object.assign(HTMLElement.prototype, { getAnimations: () => [] });
    render(
      h(MoveAnimation, {
        id: 7,
        board: parseFEN('k6R/8/8/8/8/8/8/K7 w - - 0 1'),
        animation: {
          motions: [{ id: 'R', piece: 'R', path, removed: false }]
        } as never,
        pieceImages: images('bK', 'wK', 'wR'),
        flipped,
        lightSquare: '#ffffff',
        onDone: (id) => void done.push(id)
      })
    );
    const layer = document.querySelector('[data-move-animation]')!;
    const still = [...layer.querySelectorAll('.still')].map(
      (cell) =>
        `${style(cell, '--x')} ${style(cell, '--y')} ${cell.getAttribute('data-shade')}`
    );
    const steps = [...layer.querySelectorAll('.segment')].map((cell) =>
      ['--from-x', '--from-y', '--to-x', '--to-y', '--segment-index']
        .map((name) => style(cell, name))
        .concat(cell.getAttribute('data-last')!)
        .join(' ')
    );
    const stages = layer.getAttribute('data-stages');
    await settle();
    return { still, steps, stages, done };
  };

  test('leaves the other pieces in place and says when it is over', async () => {
    const { still, steps, stages, done } = await show(false, [63, 7]);
    assert.deepEqual(still, ['0% 0% light', '0% 700% dark']);
    assert.deepEqual(steps, ['700% 700% 700% 0% 0 true']);
    assert.equal(stages, '1');
    assert.deepEqual(done, [7]);
  });

  test('turns with the board and walks through every stop', async () => {
    const { still, steps, stages } = await show(true, [56, 58, 2, 7, 7]);
    assert.deepEqual(still, ['700% 700% light', '700% 0% dark']);
    assert.deepEqual(steps, [
      '700% 0% 500% 0% 0 false',
      '500% 0% 500% 700% 1 false',
      '500% 700% 0% 700% 2 false',
      '0% 700% 0% 700% 3 true'
    ]);
    assert.equal(stages, '3');
  });
});
