import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { type ComponentProps, createElement as h } from 'react';

import {
  type BoardKeyboardApi,
  InteractiveBoard
} from '@/modules/board/components/InteractiveBoard';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

const board = parseFEN('8/8/8/8/8/8/8/K6k w - - 0 1');

type Props = ComponentProps<typeof InteractiveBoard>;

function show(props: Partial<Props> = {}) {
  const removed: Array<[number, number]> = [];
  const selected: Array<[number, number]> = [];
  const marks: number[] = [];
  const base: Props = {
    board,
    lightSquare: '#ffffff',
    darkSquare: '#000000',
    pieceImages: {},
    flipped: false,
    onPieceRemove: (row, col) => removed.push([row, col]),
    onSquareSelect: (row, col) => selected.push([row, col]),
    onMarksChange: (count) => marks.push(count),
    ...props
  };
  const view = render(h(InteractiveBoard, base));
  const update = (next: Partial<Props>) =>
    view.rerender(h(InteractiveBoard, { ...base, ...next }));
  return { removed, selected, marks, update };
}

const grid = () => screen.getByRole('grid');
const square = (row: number, col: number) =>
  grid().querySelector(`[data-row="${row}"][data-col="${col}"]`)!;

const pointer = (target: EventTarget) =>
  actSync(() =>
    target.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  );

const keyUp = (key: string) =>
  actSync(() =>
    grid().dispatchEvent(
      Object.assign(new Event('keyup', { bubbles: true }), { key })
    )
  );

describe('board tools', () => {
  afterEach(cleanup);

  test('without a tool a click selects the square', () => {
    const { selected, removed, marks } = show();
    user.click(square(7, 0));
    assert.deepEqual([selected, removed, marks], [[[7, 0]], [], [0]]);
    assert.match(grid().getAttribute('aria-label')!, /edit mode/);
  });

  test('erase removes a piece and leaves empty squares alone', () => {
    const { selected, removed } = show({ tool: 'erase' });
    user.click(square(7, 7));
    user.click(square(0, 0));
    assert.deepEqual([selected, removed], [[], [[7, 7]]]);
    assert.match(grid().getAttribute('aria-label')!, /Erase mode/);
    assert.equal(grid().getAttribute('data-tool'), 'erase');
  });

  test('highlight toggles a square', () => {
    const { marks } = show({ tool: 'highlight' });
    user.click(square(3, 3));
    user.click(square(4, 4));
    user.click(square(3, 3));
    assert.deepEqual(marks, [0, 1, 2, 1]);
  });

  test('two squares make an arrow, the same square makes none', () => {
    const { marks } = show({ tool: 'arrow' });
    user.click(square(6, 4));
    user.click(square(4, 4));
    assert.deepEqual(marks, [0, 1]);
    user.click(square(2, 2));
    user.click(square(2, 2));
    assert.deepEqual(marks, [0, 1, 2, 1]);
  });

  test('Escape and leaving the board cancel a started arrow', () => {
    const { marks, removed } = show({ tool: 'arrow' });
    user.click(square(6, 4));
    assert.equal(user.keyDown(grid(), 'Escape'), false);
    assert.deepEqual(marks, [0, 1, 0]);
    user.click(square(6, 4));
    grid().focus();
    actSync(() => (document.activeElement as HTMLElement).blur());
    assert.deepEqual(marks, [0, 1, 0, 1, 0]);
    user.click(square(6, 4));
    for (const key of ['Delete', 'Backspace'])
      assert.equal(user.keyDown(grid(), key), false, key);
    assert.deepEqual(removed, []);
  });

  test('arrow keys pass a board that was not entered with Tab', () => {
    const cursor = () => grid().getAttribute('aria-activedescendant');
    const { update } = show({ arrowKeysLeave: true });
    grid().focus();
    assert.equal(user.keyDown(grid(), 'ArrowLeft'), true);
    keyUp('Tab');
    pointer(square(7, 0));
    assert.equal(user.keyDown(grid(), 'ArrowLeft'), true);
    assert.equal(cursor(), null);
    update({ arrowKeysLeave: false });
    assert.equal(user.keyDown(grid(), 'ArrowLeft'), false);
    assert.equal(cursor(), 'sq-0-0');
  });

  test('a board entered with Tab keeps the arrow keys after a dialog', () => {
    show({ arrowKeysLeave: true });
    grid().focus();
    keyUp('ArrowRight');
    assert.equal(user.keyDown(grid(), 'ArrowRight'), true);
    keyUp('Tab');
    actSync(() => (document.activeElement as HTMLElement).blur());
    grid().focus();
    assert.equal(user.keyDown(grid(), 'ArrowRight'), false);
    assert.equal(grid().getAttribute('aria-activedescendant'), 'sq-0-0');
  });

  test('marks made with a tool stay when the position changes', () => {
    const { marks, update } = show({ tool: 'highlight' });
    user.click(square(3, 3));
    update({ tool: 'highlight', board: board.map((rank) => [...rank]) });
    assert.deepEqual(marks, [0, 1]);
    update({ board: board.map((rank) => [...rank]) });
    assert.deepEqual(marks, [0, 1]);
  });

  test('the editor can clear the marks and focus the board', () => {
    const apis: BoardKeyboardApi[] = [];
    const { marks } = show({
      tool: 'highlight',
      onKeyboardApi: (next) => apis.push(next)
    });
    const api = apis.at(-1)!;
    user.click(square(3, 3));
    actSync(() => api.clearMarks());
    assert.deepEqual(marks, [0, 1, 0]);
    actSync(() => api.focus());
    assert.equal(document.activeElement?.getAttribute('role') === 'grid', true);
    (document.activeElement as HTMLElement).blur();
    actSync(() => api.pickUpFromPalette('Q'));
    assert.equal(document.activeElement?.getAttribute('role') === 'grid', true);
  });
});
