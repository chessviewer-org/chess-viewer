import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const trigger = () => screen.getByRole('button', { name: 'Save' });
const expanded = () => trigger().getAttribute('aria-expanded');
const focused = () => document.activeElement?.textContent;
const key = async (name: string) => {
  user.keyDown(document.activeElement!, name);
  await settle();
};

describe('the Save menu', () => {
  test('is worked with the keyboard and returns focus', async () => {
    await visit('/fairy-chess');
    trigger().focus();
    await key('ArrowDown');
    assert.equal(expanded(), 'true');
    assert.equal(focused(), 'Popeye .inp');
    await key('ArrowDown');
    assert.equal(focused(), 'Olive .olv');
    await key('Escape');
    assert.equal(expanded(), 'false');
    assert.equal(document.activeElement, trigger());
    await key('ArrowUp');
    assert.equal(focused(), 'Olive .olv');
  });
});
