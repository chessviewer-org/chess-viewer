import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const toggle = (name: string) => screen.getByRole('button', { name });
const expanded = () =>
  ['Main sections', 'Account menu'].map((name) =>
    toggle(name).getAttribute('aria-expanded')
  );
const link = (href: string) =>
  [...document.querySelectorAll('a')].filter(
    (anchor) => anchor.getAttribute('href') === href
  );

describe('the navigation bar', () => {
  test('choosing the page that is already open closes the sections', async () => {
    await visit('/about');
    user.click(toggle('Main sections'));
    await settle();
    assert.deepEqual(expanded(), ['true', 'false']);
    user.click(link('/latex').at(-1)!);
    await settle(50);
    assert.equal(location.pathname, '/latex');
    assert.deepEqual(expanded(), ['false', 'false']);
    user.click(toggle('Main sections'));
    await settle();
    user.click(link('/latex').at(-1)!);
    await settle();
    assert.deepEqual(expanded(), ['false', 'false']);
    assert.equal(document.activeElement, toggle('Main sections'));
  });

  test('Donate closes both menus even on its own page', async () => {
    await visit('/about?tab=donate');
    const donate = link('/about?tab=donate')[0]!;
    assert.equal(donate.getAttribute('aria-current'), 'page');
    for (const name of ['Main sections', 'Account menu']) {
      user.click(toggle(name));
      await settle();
      assert.equal(expanded().includes('true'), true);
      user.click(donate);
      await settle();
      assert.deepEqual(expanded(), ['false', 'false']);
    }
  });
});
