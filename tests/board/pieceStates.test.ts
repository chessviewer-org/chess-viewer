import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { createElement as h } from 'react';

import { DraggablePiece } from '@/modules/board/components/DraggablePiece';
import { MoveAnimation } from '@/modules/board/components/MoveAnimation';
import {
  type DragApi,
  DragApiCtx,
  type DragSession
} from '@/modules/board/drag/dragContext';
import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { MiniPreview } from '@/modules/board/MiniPreview/MiniPreview';
import { PiecePalette } from '@/modules/board/PiecePalette/PiecePalette';

import { settle } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  restoreStubs();
});

const image = (name: string, width = 45) => {
  const picture = new Image();
  Object.defineProperties(picture, {
    src: { value: `/${name}.svg` },
    complete: { value: true },
    naturalWidth: { value: width }
  });
  return picture;
};
const images = (...names: string[]) =>
  Object.fromEntries(names.map((name) => [name, image(name)]));
const pictures = () => [...document.querySelectorAll('img')];
const undraggable = () =>
  pictures().every((picture) => picture.getAttribute('draggable') === 'false');

describe('a piece that can be dragged', () => {
  const setup = () => {
    let active: ChessDragData | null = null;
    const listeners = new Set<() => void>();
    const started: DragSession[] = [];
    const api: DragApi = {
      startDrag: (session) => void started.push(session),
      isDragging: () => active !== null,
      getActive: () => active,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      registerDropTarget: () => {},
      unregisterDropTarget: () => {}
    };
    render(
      h(
        DragApiCtx.Provider,
        { value: api },
        h(DraggablePiece, {
          piece: 'K',
          pieceImage: image('wK'),
          row: 7,
          col: 4,
          isFromPalette: false
        })
      )
    );
    const piece = document.querySelector<HTMLElement>('.piece')!;
    return {
      piece,
      started,
      drag: (next: ChessDragData | null) =>
        actSync(() => {
          active = next;
          for (const listener of listeners) listener();
        })
    };
  };
  const look = ({ style }: HTMLElement) => [
    String(style.opacity),
    style.visibility,
    style.transition === 'none'
  ];

  test('leaves its square only while it is in the hand itself', () => {
    const { piece, drag } = setup();
    const king = { piece: 'K', fromRow: 7, fromCol: 4, isFromPalette: false };
    assert.deepEqual(look(piece), ['1', 'inherit', false]);
    assert.equal(undraggable(), true);
    drag(king);
    assert.deepEqual(look(piece), ['0', 'hidden', true]);
    drag({ ...king, fromCol: 3 });
    assert.deepEqual(look(piece), ['1', 'inherit', false]);
    drag(king);
    drag(null);
    assert.deepEqual(look(piece), ['1', 'inherit', false]);
  });

  test('says where it comes from', () => {
    const { piece, started } = setup();
    const down = new Event('pointerdown', { bubbles: true });
    Object.assign(piece, {
      hasPointerCapture: () => false,
      setPointerCapture: () => {}
    });
    for (const [key, value] of Object.entries({
      isPrimary: true,
      button: 0,
      pointerType: 'mouse',
      pointerId: 1,
      clientX: 10,
      clientY: 10
    }))
      Object.defineProperty(down, key, { value });
    actSync(() => void piece.dispatchEvent(down));
    user.pointer(piece, 'pointermove', 60, 60);
    assert.deepEqual(
      started.map(({ dragData }) => dragData),
      [{ piece: 'K', fromRow: 7, fromCol: 4, isFromPalette: false }]
    );
  });
});

describe('the palette and the keyboard', () => {
  const show = (props: object = {}) => {
    const picked: string[] = [];
    const heard: string[] = [];
    const listen = (event: Event) => void heard.push(event.type);
    const host = render(
      h(PiecePalette, {
        pieceImages: images('wK', 'bK'),
        onSelect: (piece) => void picked.push(`click ${piece}`),
        onKeyboardPick: (piece) => void picked.push(`key ${piece}`),
        ...props
      })
    ).container;
    host.addEventListener('click', listen);
    host.addEventListener('keydown', listen);
    return { picked, heard };
  };
  const king = () => screen.getByRole('button', { name: 'Place White King' });

  test('sorts the standard pieces by colour', () => {
    show();
    assert.deepEqual(
      screen
        .getAllByRole('group')
        .map((group) => [
          group.getAttribute('aria-label'),
          ...[...group.querySelectorAll('button')].map((item) =>
            item.getAttribute('aria-label')!.split(' ').slice(1).join(' ')
          )
        ]),
      ['White', 'Black'].map((side) => [
        side,
        ...['King', 'Queen', 'Rook', 'Bishop', 'Knight', 'Pawn'].map(
          (name) => `${side} ${name}`
        )
      ])
    );
  });

  test('keeps a handled click or key for itself and lets others through', () => {
    const { picked, heard } = show();
    user.click(king());
    assert.equal(user.keyDown(king(), 'Enter'), false);
    assert.equal(user.keyDown(king(), ' '), false);
    assert.deepEqual(heard, []);
    assert.equal(user.keyDown(king(), 'Tab'), true);
    assert.deepEqual(heard, ['keydown']);
    assert.deepEqual(picked, ['click K', 'key K', 'key K']);
  });

  test('answers to the numbers of its own set unless it is switched off', () => {
    const pressed = (key: string, props: object = {}) => {
      const { picked } = show(props);
      user.keyDown(document.body, key);
      cleanup();
      return picked;
    };
    assert.deepEqual(pressed('1'), ['key K']);
    assert.deepEqual(pressed('7'), []);
    assert.equal(pressed('7', { fairy: true }).length, 1);
    assert.deepEqual(pressed('1', { keyboardEnabled: false }), []);
  });
});

describe('the small preview and its images', () => {
  test('waits for images that have no picture in them yet', () => {
    const drawn = (width: number) => {
      render(
        h(MiniPreview, {
          fen: 'k6R/8/8/8/8/8/8/K7 w - - 0 1',
          pieceImages: Object.fromEntries(
            ['bK', 'wK', 'wR'].map((name) => [name, image(name, width)])
          ),
          piecesLoading: true
        })
      );
      const count = pictures().length;
      const still = undraggable();
      cleanup();
      return [count, still];
    };
    assert.deepEqual(drawn(0), [0, true]);
    assert.deepEqual(drawn(1), [3, true]);
  });

  test('separates the pieces of every dark hatched square', () => {
    localStorage.setItem('cv_square_pattern', '"hatched"');
    render(
      h(MiniPreview, {
        fen: 'RRRRRRRR/8/8/8/8/8/8/8 w - - 0 1',
        pieceImages: images('wR')
      })
    );
    assert.deepEqual(
      pictures().map(({ parentElement }) =>
        parentElement!.classList.contains('halo')
      ),
      [false, true, false, true, false, true, false, true]
    );
  });
});

describe('the layer of a played move', () => {
  const show = (
    motions: object[],
    running: Array<Promise<unknown>> = [],
    fen = 'RRRRRRRR/RRRRRRRR/8/8/8/8/8/8 w - - 0 1'
  ) => {
    const done: number[] = [];
    stubProperty(HTMLElement.prototype, 'getAnimations', (options?: object) =>
      options && 'subtree' in options && options.subtree === true
        ? running.map((finished) => ({ finished }))
        : []
    );
    render(
      h(MoveAnimation, {
        id: 7,
        board: parseFEN(fen),
        animation: { motions } as never,
        pieceImages: images('wR'),
        flipped: false,
        lightSquare: '#ffffff',
        onDone: (id) => void done.push(id)
      })
    );
    return done;
  };
  const rook = (path: number[], extra: object = {}) => ({
    id: 'R',
    piece: 'R',
    path,
    removed: false,
    ...extra
  });
  const segments = () =>
    [...document.querySelectorAll<HTMLElement>('.segment')].map((step) =>
      ['--from-x', '--from-y', '--to-x', '--to-y', '--segments']
        .map((name) => step.style.getPropertyValue(name))
        .join(' ')
    );

  test('ends when the last animation has ended', async () => {
    let finish!: (value: unknown) => void;
    const done = show(
      [rook([0, 16])],
      [new Promise((resolve) => (finish = resolve))]
    );
    await settle();
    assert.deepEqual(done, []);
    finish(null);
    await settle();
    assert.deepEqual(done, [7]);
  });

  test('says nothing once it has been taken away', async () => {
    const done = show([rook([0, 16])]);
    cleanup();
    await settle();
    assert.deepEqual(done, []);
  });

  test('shades both rows like the board and holds every image still', () => {
    show([rook([0, 16])]);
    const shades = [...document.querySelectorAll('.still')].map((cell) =>
      cell.getAttribute('data-shade')
    );
    const row = (first: string, second: string) =>
      Array.from({ length: 8 }, (_, col) => (col % 2 ? second : first));
    assert.deepEqual(shades, [
      ...row('light', 'dark'),
      ...row('dark', 'light')
    ]);
    assert.equal(pictures().length, 17);
    assert.equal(undraggable(), true);
  });

  test('has a stage for every stop up to three', () => {
    const stages = (path: number[]) => {
      show([rook(path)]);
      const count = document
        .querySelector('[data-move-animation]')!
        .getAttribute('data-stages');
      cleanup();
      return count;
    };
    assert.deepEqual(
      [
        [0, 1],
        [0, 1, 2],
        [0, 1, 2, 3],
        [0, 1, 2, 3, 4]
      ].map(stages),
      ['1', '2', '3', '3']
    );
  });

  test('draws a piece that stays, and none without a path or an image', () => {
    show([rook([9]), rook([]), rook([1, 2], { piece: 'Q' })]);
    assert.deepEqual(segments(), ['100% 100% 100% 100% 1']);
    assert.equal(
      document
        .querySelector('[data-move-animation]')!
        .getAttribute('data-stages'),
      '1'
    );
  });
});
