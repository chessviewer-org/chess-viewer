import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import {
  cleanup,
  layout,
  mediaFeatures,
  screen,
  user
} from '@tests/support/domEnvironment';
import { installFakeEngines } from '@tests/support/fakeEngines';

installFakeEngines();
beforeEach(resetBrowser);
afterEach(cleanup);

function square(row: number, col: number) {
  const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
  assert.ok(cell, `square ${row},${col}`);
  return cell;
}

async function play(from: [number, number], to: [number, number]) {
  user.click(square(...from));
  await settle();
  user.click(square(...to));
  await settle(100);
}

function playedMoves() {
  return screen
    .getAllByRole('button')
    .filter((button) => button.dataset['analysisNode'] !== undefined)
    .map((button) => button.getAttribute('aria-label'));
}

async function openGame() {
  mediaFeatures.add('(any-pointer: fine)');
  await visit('/');
  user.click(screen.getAllByRole('button', { name: 'Computer analysis' })[0]!);
  await waitFor(
    () => screen.queryByRole('button', { name: 'Show Nf3 on the board' }),
    'the engine line'
  );
  await play([6, 4], [4, 4]);
  await play([1, 4], [3, 4]);
  await waitFor(() => playedMoves().length === 2, 'two played moves');
}

function move(label: string) {
  const button = screen.getByRole('button', { name: label });
  layout(button.closest('[data-analysis-scroll]')!, {
    top: 0,
    left: 0,
    width: 300,
    height: 400
  });
  layout(button, { top: 20, left: 10, width: 40, height: 20 });
  return button;
}

async function openMenu(label: string) {
  const trigger = move(label);
  user.keyDown(trigger, 'ContextMenu');
  await settle();
  return trigger;
}

function menuItem(name: string | RegExp) {
  return screen.getByRole('menuitem', { name });
}

describe('Move history context menu', () => {
  test('opens for the move with keyboard focus on its first action', async () => {
    await openGame();
    assert.deepEqual(playedMoves(), ['Played e4', 'Played e5']);
    const trigger = await openMenu('Played e4');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    const menu = screen.getByRole('menu', { name: 'Actions for e4' });
    assert.deepEqual(
      screen
        .getAllByRole('menuitem')
        .map((item) => [item.textContent, item.disabled]),
      [
        ['New variation line', false],
        ['Promote to main line', true],
        ['Annotation', false],
        ['Delete move and continuation', false],
        ['Delete moves before this', false],
        ['Delete moves after this', false],
        ['Restore last edit', true]
      ]
    );
    assert.equal(document.activeElement, menuItem('New variation line'));
    user.keyDown(menu, 'Escape');
    await settle(50);
    assert.equal(screen.queryByRole('menu', { name: 'Actions for e4' }), null);
    assert.equal(document.activeElement, trigger);
  });

  test('stays closed on devices without a fine pointer', async () => {
    await openGame();
    mediaFeatures.clear();
    const trigger = await openMenu('Played e4');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(screen.queryByRole('menu', { name: 'Actions for e4' }), null);
  });

  test('annotates a move and restores it with the last-edit action', async () => {
    await openGame();
    await openMenu('Played e4');
    user.click(menuItem('Annotation'));
    await settle();
    assert.deepEqual(
      screen.getAllByRole('menuitemradio').map((item) => item.textContent),
      [
        '!Good move',
        '?Poor move',
        '!!Brilliant move',
        '??Blunder',
        '!?Interesting move',
        '?!Dubious move'
      ]
    );
    user.click(screen.getByRole('menuitemradio', { name: '!!Brilliant move' }));
    await settle();
    assert.deepEqual(playedMoves(), ['Played e4 !!', 'Played e5']);
    await openMenu('Played e4 !!');
    assert.equal(menuItem(/^Annotation/).textContent, 'Annotation!!');
    user.click(menuItem(/^Annotation/));
    await settle();
    assert.equal(
      screen
        .getByRole('menuitemradio', { name: '!!Brilliant move' })
        .getAttribute('aria-checked'),
      'true'
    );
    user.keyDown(
      screen.getByRole('menu', { name: 'Actions for e4' }),
      'Escape'
    );
    await settle();
    await openMenu('Played e4 !!');
    user.click(menuItem('Restore last edit'));
    await settle();
    assert.deepEqual(playedMoves(), ['Played e4', 'Played e5']);
  });

  test('deletes a move together with its continuation', async () => {
    await openGame();
    await openMenu('Played e4');
    user.click(menuItem('Delete move and continuation'));
    await settle();
    assert.deepEqual(playedMoves(), []);
  });

  test('deletes the moves after the chosen one', async () => {
    await openGame();
    await openMenu('Played e4');
    user.click(menuItem('Delete moves after this'));
    await settle();
    assert.deepEqual(playedMoves(), ['Played e4']);
  });

  test('a new variation waits for a move and can be cancelled', async () => {
    await openGame();
    const cancel = () =>
      screen.queryByRole('button', { name: 'Cancel new variation' });
    await openMenu('Played e5');
    user.click(menuItem('New variation line'));
    await settle();
    assert.notEqual(cancel(), null);
    user.click(cancel()!);
    await settle();
    assert.equal(cancel(), null);
    assert.deepEqual(playedMoves(), ['Played e4', 'Played e5']);

    await openMenu('Played e5');
    user.click(menuItem('New variation line'));
    await settle();
    await play([1, 2], [3, 2]);
    await waitFor(() => playedMoves().length === 3, 'the variation');
    assert.deepEqual(playedMoves(), ['Played e4', 'Played e5', 'Played c5']);
    assert.equal(cancel(), null);
  });
});
