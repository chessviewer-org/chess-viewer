import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { type ComponentProps, createElement as h } from 'react';

import {
  type BoardKeyboardApi,
  InteractiveBoard
} from '@/modules/board/components/InteractiveBoard';
import styles from '@/modules/board/styles/board.module.scss';

import { actSync } from '@tests/support/dom';
import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

const board = parseFEN('8/8/8/8/8/8/8/K6k w - - 0 1');

type Props = ComponentProps<typeof InteractiveBoard>;

function show(props: Partial<Props> = {}) {
  const base: Props = {
    board,
    lightSquare: '#ffffff',
    darkSquare: '#000000',
    pieceImages: {},
    flipped: false,
    ...props
  };
  const view = render(h(InteractiveBoard, base));
  return (next: Partial<Props>) =>
    view.rerender(h(InteractiveBoard, { ...base, ...next }));
}

const grid = () => screen.getByRole('grid');
const square = (row: number, col: number) =>
  grid().querySelector(`[data-row="${row}"][data-col="${col}"]`)!;
const marked = (className: string) =>
  [...grid().querySelectorAll('[data-row]')]
    .filter((cell) => cell.querySelector(`.${className}`))
    .map(
      (cell) =>
        `${cell.getAttribute('data-row')}${cell.getAttribute('data-col')}`
    );

describe('the squares of the board', () => {
  afterEach(cleanup);

  test('lie in reading order and turn around with the board', () => {
    const order = () =>
      [...grid().querySelectorAll('[data-row]')].map((cell) => cell.id);
    const update = show();
    const upright = order();
    assert.equal(upright.length, 64);
    assert.deepEqual(
      [upright[0], upright[7], upright[8], upright[63]],
      ['sq-0-0', 'sq-0-7', 'sq-1-0', 'sq-7-7']
    );
    update({ flipped: true });
    assert.deepEqual(order(), [...upright].reverse());
  });

  test('mark every destination of a rank and tell captures apart', () => {
    show({
      destinations: [
        { to: [6, 0], capture: false },
        { to: [6, 1], capture: true },
        { to: [7, 1], capture: false }
      ]
    });
    assert.deepEqual(marked(styles.destination), ['60', '71']);
    assert.deepEqual(marked(styles.capture), ['61']);
  });

  test('a click between the squares selects nothing', () => {
    const selected: number[][] = [];
    show({ onSquareSelect: (...at) => selected.push(at) });
    user.click(grid());
    user.click(square(0, 3));
    assert.deepEqual(selected, [[0, 3]]);
  });
});

describe('the keyboard on the board', () => {
  afterEach(cleanup);

  test('carries a piece to another square and announces itself', () => {
    const drops: unknown[][] = [];
    let touched = 0;
    show({
      onPieceDrop: (...args) => {
        drops.push(args);
      },
      onKeyboardInteraction: () => {
        touched++;
      }
    });
    const press = (key: string) => user.keyDown(grid(), key);
    assert.equal(press('ArrowRight'), false);
    assert.equal(grid().getAttribute('aria-activedescendant'), 'sq-0-0');
    for (let step = 0; step < 7; step++) press('ArrowDown');
    press('Enter');
    press('ArrowUp');
    press('Enter');
    assert.deepEqual(drops, [['K', 7, 0, 6, 0, false]]);
    assert.equal(touched, 11);
  });

  test('typing that is being composed or already handled is ignored', () => {
    show();
    user.keyDown(grid(), 'ArrowDown', { defaultPrevented: true });
    assert.equal(grid().hasAttribute('aria-activedescendant'), false);
    user.keyDown(grid(), 'ArrowDown', { isComposing: true });
    assert.equal(grid().hasAttribute('aria-activedescendant'), false);
  });

  test('the cursor disappears when the board loses focus', () => {
    show();
    grid().focus();
    user.keyDown(grid(), 'ArrowDown');
    assert.deepEqual(marked(styles.cursor), ['00']);
    actSync(() => grid().blur());
    assert.deepEqual(marked(styles.cursor), []);
    assert.equal(grid().hasAttribute('aria-activedescendant'), false);
  });

  test('a palette piece moves the focus to the board', () => {
    let api: BoardKeyboardApi | undefined;
    show({
      onKeyboardApi: (next) => {
        api = next;
      }
    });
    assert.notEqual(document.activeElement, grid());
    actSync(() => api?.pickUpFromPalette('Q'));
    assert.equal(document.activeElement, grid());
    assert.equal(grid().getAttribute('aria-activedescendant'), 'sq-0-0');
    actSync(() => api?.clearHeld());
    assert.equal(grid().hasAttribute('aria-activedescendant'), false);
  });
});

describe('marks drawn on the board', () => {
  afterEach(cleanup);

  const draw = () => {
    layout(grid(), { top: 0, left: 0, width: 80, height: 80 });
    const root = grid().parentElement!;
    const at = { button: 2, buttons: 2 };
    for (const [type, x, y] of [
      ['pointerdown', 5, 5],
      ['pointermove', 35, 35],
      ['pointerup', 35, 35]
    ] as const) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      const init = {
        ...at,
        buttons: type === 'pointerup' ? 0 : 2,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true
      };
      for (const [key, value] of Object.entries(init))
        Object.defineProperty(event, key, { value });
      actSync(() => {
        (type === 'pointerdown' ? root : window).dispatchEvent(event);
      });
    }
  };

  test('vanish with the position unless a drawing tool is active', () => {
    const marks: number[] = [];
    const onMarksChange = (count: number) => {
      marks.push(count);
    };
    const next = parseFEN('8/8/8/8/8/8/8/1K5k w - - 0 1');
    const update = show({ onMarksChange });
    draw();
    assert.deepEqual(marks, [0, 1]);
    update({ onMarksChange, board: next });
    assert.deepEqual(marks, [0, 1, 0]);
    cleanup();
    marks.splice(0);
    const keep = show({ onMarksChange, tool: 'highlight' });
    user.click(square(3, 3));
    keep({ onMarksChange, tool: 'highlight', board: next });
    assert.deepEqual(marks, [0, 1]);
  });

  test('cannot be made where drawing is off', () => {
    const marks: number[] = [];
    show({
      drawingEnabled: false,
      onMarksChange: (count) => {
        marks.push(count);
      }
    });
    draw();
    assert.deepEqual(marks, [0]);
  });
});
