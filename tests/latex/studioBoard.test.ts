import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { StudioBoard } from '@/views/latex/components/StudioBoard';

import { waitFor } from '@tests/support/appHarness';
import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const FAIRY = '8/8/8/8/2*1Q5/8/8/K6k w - - 0 1';

function show(fen = KINGS, flipped = false) {
  const changes: string[] = [];
  render(
    h(
      BoardAppearanceProvider,
      null,
      h(StudioBoard, {
        fen,
        flipped,
        onChange: (next: string) => void changes.push(next)
      })
    )
  );
  return changes;
}

const root = () => document.querySelector<HTMLElement>('[data-studio-board]')!;
const grid = () => screen.getByRole('grid');
const square = (row: number, col: number) =>
  grid().querySelector(`[data-row="${row}"][data-col="${col}"]`)!;
const selected = () =>
  [...grid().querySelectorAll('[aria-selected="true"]')].map(({ id }) => id);
const button = (name: string) => screen.getByRole('button', { name });
const pressed = (name: string) => button(name).getAttribute('aria-pressed');
const marginals = () =>
  [...root().querySelectorAll('[aria-hidden="true"]')]
    .map(({ textContent }) => textContent)
    .filter((text) => /^([a-h]{8}|[1-8]{8})$/.test(text));

describe('the board of the studio', () => {
  afterEach(cleanup);

  test('is labelled from the side it is seen from', () => {
    show();
    assert.deepEqual(marginals(), ['87654321', 'abcdefgh']);
    assert.equal(grid().querySelector('[data-row]')!.id, 'sq-0-0');
    cleanup();
    show(KINGS, true);
    assert.deepEqual(marginals(), ['12345678', 'hgfedcba']);
    assert.equal(grid().querySelector('[data-row]')!.id, 'sq-7-7');
  });

  test('offers the pieces that the position uses', () => {
    show();
    assert.deepEqual(
      [pressed('Standard'), pressed('Fairy')],
      ['true', 'false']
    );
    cleanup();
    show(FAIRY);
    assert.deepEqual(
      [pressed('Standard'), pressed('Fairy')],
      ['false', 'true']
    );
  });

  test('sizes its pieces by an eighth of its width', () => {
    show();
    const board = grid().parentElement!.parentElement!;
    const observed = [grid(), grid().parentElement!, board];
    for (const element of observed)
      layout(element, { top: 0, left: 0, width: 400, height: 400 });
    assert.equal(root().style.getPropertyValue('--square-size'), '50px');
  });

  test('follows a change of its width', (t) => {
    let resized = () => {};
    let watched: unknown;
    class Observer {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe(element: unknown) {
        watched = element;
      }
      disconnect() {
        watched = null;
      }
    }
    const original = globalThis.ResizeObserver;
    t.after(() => {
      globalThis.ResizeObserver = original;
    });
    globalThis.ResizeObserver = Observer as unknown as typeof ResizeObserver;
    show();
    assert.equal(root().style.getPropertyValue('--square-size'), '0px');
    layout(watched as Element, { top: 0, left: 0, width: 240, height: 240 });
    resized();
    assert.equal(root().style.getPropertyValue('--square-size'), '30px');
    cleanup();
    assert.equal(watched, null);
  });

  test('shows the pieces of the chosen kind', async () => {
    show();
    const rotation = () =>
      root().querySelector('[aria-label="Rotation in degrees"]');
    assert.equal(rotation(), null);
    user.click(button('Fairy'));
    await waitFor(() => rotation(), 'the fairy pieces');
    assert.equal(root().textContent.includes('Loading fairy pieces'), false);
    user.click(button('Standard'));
    assert.equal(rotation(), null);
  });

  test('moves a piece by two clicks', () => {
    const changes = show();
    user.click(square(7, 0));
    assert.deepEqual(selected(), ['sq-7-0']);
    user.click(square(3, 3));
    assert.deepEqual(changes, ['8/8/8/3K4/8/8/8/7k w - - 0 1']);
  });

  test('erases only while the eraser is on', () => {
    const changes = show();
    assert.equal(grid().hasAttribute('data-tool'), false);
    user.click(button('Erase pieces'));
    assert.equal(grid().getAttribute('data-tool'), 'erase');
    user.click(square(7, 7));
    assert.deepEqual(changes, ['8/8/8/8/8/8/8/K7 w - - 0 1']);
  });

  test('Escape and another palette end the selection', () => {
    show();
    user.click(square(7, 0));
    user.keyDown(root(), 'Enter');
    assert.deepEqual(selected(), ['sq-7-0']);
    user.keyDown(root(), 'Escape');
    assert.deepEqual(selected(), []);
    user.click(square(7, 0));
    user.click(button('Fairy'));
    assert.deepEqual(selected(), []);
    assert.equal(pressed('Fairy'), 'true');
  });
});
