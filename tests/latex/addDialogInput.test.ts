import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { clipboard, screen, user } from '@tests/support/domEnvironment';
import { stubProperty } from '@tests/support/globals';

import { LOYD, openAddDialog, selectionCount, START } from './studioFlowSetup';

const dialog = () => screen.getByRole('dialog');
const status = () => dialog().querySelector('[role="status"]')!.textContent;
const submit = () => dialog().querySelector('button[type="submit"]')!;
const button = (name: string) => screen.getAllByRole('button', { name })[0]!;

async function open() {
  await visit('/latex');
  const box = await openAddDialog();
  await settle();
  return box;
}

function send() {
  const event = new Event('submit', { bubbles: true, cancelable: true });
  actSync(() => {
    dialog().querySelector('form')!.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

afterEach(() => {
  clipboard.text = '';
  Reflect.deleteProperty(navigator, 'permissions');
});

describe('filling the add dialog', () => {
  test('one copied position is enough to fill it', async () => {
    clipboard.text = LOYD;
    stubProperty(navigator, 'permissions', {
      query: () => Promise.resolve({ state: 'granted' })
    });
    assert.equal((await open()).value, LOYD);
  });

  test('pasting returns to the box, an empty clipboard is named', async () => {
    const box = await open();
    button('Paste').focus();
    user.click(button('Paste'));
    await waitFor(() => status() !== '', 'the answer');
    assert.equal(status(), 'Your clipboard is empty.');
    assert.equal(document.activeElement, button('Paste'));
    clipboard.text = START;
    user.click(button('Paste'));
    await waitFor(() => box.value === START, 'the pasted text');
    assert.equal(document.activeElement, box);
  });

  test('a PGN is announced and explained as such', async () => {
    const box = await open();
    assert.match(dialog().textContent, /One FEN per line/);
    user.click(button('PGN'));
    await settle();
    assert.match(dialog().textContent, /Imports legal game positions/);
    assert.doesNotMatch(dialog().textContent, /One FEN per line/);
    user.type(box, '1. e4 e5 2. Nf3 *');
    await waitFor(() => !submit().disabled, 'the game');
    assert.equal(submit().textContent, 'Add diagram');
  });
});

describe('submitting the add dialog', () => {
  test('does nothing until a position is recognised', async () => {
    const box = await open();
    assert.equal(send(), true);
    user.type(box, LOYD);
    assert.equal(send(), true);
    await settle();
    assert.equal(screen.queryByRole('dialog') === null, false);
    await waitFor(() => !submit().disabled, 'the position');
    assert.equal(send(), true);
    await waitFor(() => !screen.queryByRole('dialog'), 'the closed dialog');
    assert.equal(selectionCount(), '1 diagram');
  });
});
