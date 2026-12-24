import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const nav = () => screen.getByRole('navigation', { name: 'Main navigation' });
const panel = () => document.getElementById('main-sections-panel')!;
const toggle = () => screen.getByRole('button', { name: 'Main sections' });
const account = () => screen.getByRole('button', { name: 'Account menu' });
const current = (root: Parameters<typeof user.click>[0]) =>
  [...root.querySelectorAll('[aria-current="page"]')].map((link) =>
    link.getAttribute('href')
  );
const opened = () =>
  [toggle(), account()].map((button) => button.getAttribute('aria-expanded'));
const click = async (element: Parameters<typeof user.click>[0]) => {
  user.click(element);
  await settle();
};

describe('main sections', () => {
  test('the open page is marked in the bar and in the panel', async () => {
    for (const [path, marked] of [
      ['/docs', ['/docs']],
      ['/about', []],
      ['/about?tab=donate', ['/about?tab=donate']]
    ] as const) {
      await visit(path);
      assert.deepEqual(current(nav()), marked, path);
      assert.deepEqual(
        current(panel()),
        marked.filter((href) => href === '/docs')
      );
      cleanup();
    }
  });

  test('the sections and the account menu are never open together', async () => {
    await visit('/about');
    assert.equal(nav().getAttribute('data-menu-open'), 'false');
    await click(toggle());
    assert.deepEqual(opened(), ['true', 'false']);
    assert.equal(panel().getAttribute('data-open'), 'true');
    assert.equal(nav().getAttribute('data-menu-open'), 'true');
    await click(account());
    assert.deepEqual(opened(), ['false', 'true']);
    assert.equal(nav().getAttribute('data-menu-open'), 'true');
    await click(toggle());
    assert.deepEqual(opened(), ['true', 'false']);
    await click(toggle());
    assert.deepEqual(opened(), ['false', 'false']);
  });

  test('the backdrop closes whichever menu is open', async () => {
    await visit('/about');
    const siblings = () => [...panel().parentElement!.children];
    const backdrop = () => siblings()[siblings().indexOf(panel()) - 1]!;
    for (const button of [toggle, account]) {
      await click(button());
      assert.equal(backdrop().getAttribute('data-open'), 'true');
      user.click(backdrop());
      await settle();
      assert.deepEqual(opened(), ['false', 'false']);
      assert.equal(backdrop().getAttribute('data-open'), 'false');
    }
  });

  test('choosing a section closes the panel and returns to its button', async () => {
    await visit('/about');
    await click(toggle());
    await click(panel().querySelector('a[href="/about"], a[href="/docs"]')!);
    assert.equal(location.pathname, '/docs');
    assert.deepEqual(opened(), ['false', 'false']);
    assert.equal(document.activeElement, toggle());
  });

  test('links in the bar close open menus', async () => {
    await visit('/docs');
    for (const href of ['/docs', '/about?tab=donate']) {
      await click(account());
      user.click(nav().querySelector(`a[href="${href}"]`)!);
      await settle();
      assert.deepEqual(opened(), ['false', 'false'], href);
    }
  });
});
