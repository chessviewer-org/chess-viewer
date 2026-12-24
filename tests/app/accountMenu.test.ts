import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const toggle = () =>
  screen.getByRole('button', {
    name: 'Account menu'
  }) as unknown as HTMLElement;
const panel = () =>
  document.getElementById(toggle().getAttribute('aria-controls')!)!;
const expanded = () => toggle().getAttribute('aria-expanded') === 'true';
const items = () => [
  ...panel().querySelectorAll<HTMLElement>('[role="menuitem"]')
];
const focused = () => document.activeElement?.textContent;

function key(target: Element, name: string) {
  let reachedPage = false;
  const listen = () => {
    reachedPage = true;
  };
  window.addEventListener('keydown', listen);
  const allowed = user.keyDown(target, name);
  window.removeEventListener('keydown', listen);
  return { allowed, reachedPage };
}

async function open() {
  await visit('/docs');
  user.click(toggle());
  await settle();
}

describe('the account menu', () => {
  test('is closed and unreachable until its button is pressed', async () => {
    await visit('/docs');
    const state = () => [
      expanded(),
      panel().getAttribute('data-open'),
      panel().getAttribute('aria-hidden'),
      panel().getAttribute('tabindex')
    ];
    assert.deepEqual(state(), [false, 'false', 'true', '-1']);
    user.click(toggle());
    await settle();
    assert.deepEqual(state(), [true, 'true', 'false', '-1']);
    assert.deepEqual(
      items().map((item) => item.textContent),
      ['Settings', 'About', 'Sign In', 'Sign Up']
    );
    user.click(toggle());
    await settle();
    assert.equal(expanded(), false);
  });

  test('the arrows open it at either end', async () => {
    await visit('/docs');
    for (const [name, item] of [
      ['ArrowDown', 'Settings'],
      ['ArrowUp', 'Sign Up']
    ] as const) {
      toggle().focus();
      assert.equal(key(toggle(), name).allowed, false);
      await settle();
      assert.equal(expanded(), true);
      assert.equal(focused(), item);
      key(document.activeElement!, 'Escape');
      await settle();
      assert.equal(expanded(), false);
      assert.equal(document.activeElement, toggle());
    }
    assert.equal(key(toggle(), 'a').allowed, true);
    assert.equal(expanded(), false);
  });

  test('the arrows walk in a circle, Home and End jump', async () => {
    await open();
    assert.equal(key(toggle(), 'ArrowDown').allowed, false);
    const walked = [focused()];
    for (const name of [
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'End',
      'ArrowUp',
      'Home'
    ]) {
      assert.equal(key(document.activeElement!, name).allowed, false);
      walked.push(focused());
    }
    assert.deepEqual(walked, [
      'Settings',
      'Sign Up',
      'Settings',
      'About',
      'Sign Up',
      'Sign In',
      'Settings'
    ]);
    assert.equal(key(document.activeElement!, 'x').allowed, true);
    assert.equal(focused(), 'Settings');
  });

  test('Space follows the focused link', async () => {
    await open();
    key(toggle(), 'ArrowDown');
    key(document.activeElement!, 'ArrowDown');
    assert.equal(focused(), 'About');
    assert.equal(key(document.activeElement!, ' ').allowed, false);
    await settle(50);
    assert.equal(location.pathname, '/about');
    assert.equal(expanded(), false);
  });

  test('Escape closes only the menu, wherever the focus is', async () => {
    for (const from of [
      () => toggle(),
      () => items()[1]!,
      () => document.body
    ]) {
      await open();
      const target = from();
      if (target !== document.body) target.focus();
      assert.deepEqual(key(target, 'Escape'), {
        allowed: false,
        reachedPage: false
      });
      await settle();
      assert.equal(expanded(), false);
      assert.equal(document.activeElement, toggle());
      assert.equal(location.pathname, '/docs');
      cleanup();
    }
  });

  test('closes when the focus or a press goes elsewhere', async () => {
    await open();
    const elsewhere = document.querySelector('main')!;
    const send = (target: Element, type: string) =>
      actSync(() => {
        target.dispatchEvent(new Event(type, { bubbles: true }));
      });
    for (const type of ['focusin', 'mousedown']) {
      send(items()[0]!, type);
      await settle();
      assert.equal(expanded(), true);
      send(elsewhere, type);
      await settle();
      assert.equal(expanded(), false);
      user.click(toggle());
      await settle();
    }
  });
});
