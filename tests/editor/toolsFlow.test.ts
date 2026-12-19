import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';

function fen() {
  return screen.getByRole('textbox', { name: 'FEN notation input' });
}

function trigger(menu: string) {
  const button = screen
    .getAllByRole('button')
    .find(
      (candidate) =>
        candidate.getAttribute('aria-haspopup') === 'menu' &&
        candidate.textContent === menu
    );
  assert.ok(button, menu);
  return button;
}

async function editorWith(position: string) {
  await visit('/');
  user.type(fen(), position);
  await settle(100);
}

async function apply(menu: string, item: string) {
  user.click(trigger(menu));
  await settle();
  user.click(screen.getByRole('menuitem', { name: item }));
  await settle(100);
  return fen().value;
}

describe('Editor position actions', () => {
  for (const [menu, item, expected] of [
    ['Mirror', 'Left–right', '8/8/8/8/8/8/3k4/R2K4 w - - 0 1'],
    ['Mirror', 'Up–down', '4K2R/4k3/8/8/8/8/8/8 w - - 0 1'],
    ['Mirror', 'Diagonal a8–h1', '8/8/8/8/6kK/8/8/7R w - - 0 1'],
    ['Mirror', 'Diagonal a1–h8', 'R7/8/8/Kk6/8/8/8/8 w - - 0 1'],
    ['Rotate', '90° left', '7R/8/8/6kK/8/8/8/8 w - - 0 1'],
    ['Rotate', '180°', 'R2K4/3k4/8/8/8/8/8/8 w - - 0 1'],
    ['Rotate', '90° right', '8/8/8/8/Kk6/8/8/R7 w - - 0 1'],
    ['Colours', 'Swap in place', '8/8/8/8/8/8/4K3/4k2r w - - 0 1'],
    ['Colours', 'Reverse colours', '4k2r/4K3/8/8/8/8/8/8 b - - 0 1'],
    ['Shift', '← Left', '8/8/8/8/8/8/3k4/3K2R1 w - - 0 1'],
    ['Shift', '↑ Up', '8/8/8/8/8/4k3/4K2R/8 w - - 0 1']
  ] as const)
    test(`${menu} › ${item}`, async () => {
      await editorWith(LOYD);
      assert.equal(await apply(menu, item), expected);
    });

  test('shifts that would push a piece off the board are disabled', async () => {
    await editorWith(LOYD);
    user.click(trigger('Shift'));
    await settle();
    assert.deepEqual(
      screen
        .getAllByRole('menuitem')
        .map((item) => [item.textContent, item.disabled]),
      [
        ['← Left', false],
        ['→ Right', true],
        ['↑ Up', false],
        ['↓ Down', true],
        ['↖ Up-left', false],
        ['↗ Up-right', true],
        ['↙ Down-left', true],
        ['↘ Down-right', true]
      ]
    );
  });

  test('opens from the keyboard and returns focus when closed with Escape', async () => {
    await editorWith(LOYD);
    const rotate = trigger('Rotate');
    user.keyDown(rotate, 'ArrowDown');
    await settle();
    assert.equal(rotate.getAttribute('aria-expanded'), 'true');
    assert.equal(
      document.activeElement,
      screen.getByRole('menuitem', { name: '90° left' })
    );
    user.keyDown(screen.getByRole('menu', { name: 'Rotate' }), 'Escape');
    await settle();
    assert.equal(rotate.getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement, rotate);
    user.keyDown(rotate, 'ArrowUp');
    await settle();
    assert.equal(
      document.activeElement,
      screen.getByRole('menuitem', { name: '90° right' })
    );
  });
});
