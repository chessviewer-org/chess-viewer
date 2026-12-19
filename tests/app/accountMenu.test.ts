import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { signedIn } from '@tests/support/fakeSupabase';

beforeEach(resetBrowser);
afterEach(cleanup);

function accountButton() {
  return screen.getByRole('button', { name: 'Account menu' });
}

function items() {
  return screen.getAllByRole('menuitem');
}

function labels() {
  return items().map((item) => item.textContent);
}

describe('Account menu', () => {
  test('ArrowDown opens on the first item and arrows wrap around', async () => {
    await visit('/', signedIn());
    user.keyDown(accountButton(), 'ArrowDown');
    await settle();
    assert.equal(accountButton().getAttribute('aria-expanded'), 'true');
    assert.deepEqual(labels(), ['Settings', 'About', 'Sign Out']);
    assert.equal(document.activeElement, items()[0]);
    user.keyDown(document.activeElement, 'ArrowUp');
    assert.equal(document.activeElement, items()[2]);
    user.keyDown(document.activeElement, 'ArrowDown');
    assert.equal(document.activeElement, items()[0]);
    user.keyDown(document.activeElement, 'End');
    assert.equal(document.activeElement, items()[2]);
    user.keyDown(document.activeElement, 'Home');
    assert.equal(document.activeElement, items()[0]);
  });

  test('ArrowUp opens on the last item and Escape returns to the button', async () => {
    await visit('/', signedIn());
    user.keyDown(accountButton(), 'ArrowUp');
    await settle();
    assert.equal(document.activeElement, items()[2]);
    user.keyDown(document.activeElement, 'Escape');
    await settle();
    assert.equal(accountButton().getAttribute('aria-expanded'), 'false');
    assert.equal(screen.queryByRole('menu'), null);
    assert.equal(document.activeElement, accountButton());
  });

  test('Escape on the button closes an open menu', async () => {
    await visit('/', signedIn());
    user.click(accountButton());
    await settle();
    user.keyDown(accountButton(), 'ArrowDown');
    assert.equal(document.activeElement, items()[0]);
    user.keyDown(accountButton(), 'Escape');
    await settle();
    assert.equal(accountButton().getAttribute('aria-expanded'), 'false');
  });

  test('moving focus out of the menu closes it', async () => {
    await visit('/', signedIn());
    user.click(accountButton());
    await settle();
    screen.getByRole('button', { name: 'ChessViewer home' }).focus();
    await settle();
    assert.equal(screen.queryByRole('menu'), null);
  });

  test('Space opens a link item and closes the menu', async () => {
    await visit('/', signedIn());
    user.keyDown(accountButton(), 'ArrowDown');
    await settle();
    user.keyDown(document.activeElement!, ' ');
    await settle();
    assert.equal(location.pathname + location.search, '/settings?tab=profile');
    assert.equal(screen.queryByRole('menu'), null);
  });
});
