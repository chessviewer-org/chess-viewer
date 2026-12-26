import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { switchLanguage } from '@/lib/language/currentLanguage';
import { pageText } from '@/lib/language/pageText';
import { logger } from '@/lib/platform/logger';
import { handbook as azerbaijani } from '@/views/docs/content/az';
import { handbook } from '@/views/docs/handbook';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs } from '@tests/support/globals';

beforeEach(resetBrowser);
afterEach(async () => {
  cleanup();
  await switchLanguage('en');
  restoreStubs();
});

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
      ['Settings', 'Languages', 'About', 'Sign In', 'Sign Up']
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
      'Languages',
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

const languages = () => [
  ...panel().querySelectorAll<HTMLElement>('[role="menuitemradio"]')
];

async function openLanguages() {
  await open();
  user.click(items()[1]!);
  await settle();
}

describe('the languages in the account menu', () => {
  test('replace the menu, mark the current one and lead back', async () => {
    await openLanguages();
    assert.deepEqual(
      languages().map((item) => [
        item.textContent,
        item.getAttribute('lang'),
        item.getAttribute('aria-checked')
      ]),
      [
        ['English', 'en', 'true'],
        ['Azərbaycanca', 'az', 'false'],
        ['Türkçe', 'tr', 'false'],
        ['Русский', 'ru', 'false'],
        ['Deutsch', 'de', 'false'],
        ['Français', 'fr', 'false'],
        ['العربية', 'ar', 'false']
      ]
    );
    assert.equal(items().length, 1);
    assert.equal(focused(), 'English');
    key(document.activeElement!, 'ArrowDown');
    assert.equal(focused(), 'Azərbaycanca');
    key(document.activeElement!, 'Home');
    assert.equal(document.activeElement, items()[0]);
    user.click(items()[0]!);
    await settle();
    assert.equal(expanded(), true);
    assert.equal(languages().length, 0);
    assert.equal(focused(), 'Languages');
  });

  test('closing the menu returns it to the first list', async () => {
    await openLanguages();
    key(document.activeElement!, 'Escape');
    await settle();
    assert.equal(expanded(), false);
    assert.equal(document.activeElement, toggle());
    user.click(toggle());
    await settle();
    assert.equal(languages().length, 0);
    assert.equal(items().length, 5);
  });

  test('choosing the current language only closes the menu', async () => {
    await openLanguages();
    user.click(languages()[0]!);
    await settle();
    assert.deepEqual(
      [expanded(), document.activeElement === toggle()],
      [false, true]
    );
    assert.equal(localStorage.getItem('cv_language'), null);
  });

  test('another language is shown at once on the same page', async () => {
    await visit('/docs/editor');
    const { body } = document;
    const heading = () => document.querySelector('h1')!.textContent;
    assert.equal(heading(), handbook.read().editor.title);
    const english = heading();
    user.click(toggle());
    await settle();
    user.click(items()[1]!);
    await settle();
    user.click(languages()[1]!);
    const button = await waitFor(
      () => screen.queryByRole('button', { name: 'Hesab menyusu' }),
      'the Azerbaijani page'
    );
    await settle();
    assert.equal(document.body, body);
    assert.notEqual(heading(), english);
    assert.equal(heading(), azerbaijani.editor.title);
    assert.deepEqual(
      [
        location.pathname,
        document.documentElement.lang,
        localStorage.getItem('cv_language'),
        button.getAttribute('aria-expanded'),
        document.activeElement === (button as unknown)
      ],
      ['/docs/editor', 'az', 'az', 'false', true]
    );
  });

  test('a language that cannot be loaded leaves the page as it was', async (t) => {
    const logged = t.mock.method(logger, 'error', () => {});
    const broken = pageText({
      ar: () => Promise.resolve(''),
      az: () => Promise.resolve(''),
      de: () => Promise.reject(new Error('offline')),
      en: () => Promise.resolve(''),
      fr: () => Promise.resolve(''),
      ru: () => Promise.resolve(''),
      tr: () => Promise.resolve('')
    });
    await broken.load();
    await openLanguages();
    user.click(languages()[4]!);
    const alert = await waitFor(
      () => screen.queryByRole('alert'),
      'the failure'
    );
    assert.equal(
      alert.textContent,
      'This language could not be loaded. Check your connection and try again.'
    );
    assert.equal(logged.mock.callCount(), 1);
    assert.deepEqual(
      [
        expanded(),
        document.documentElement.lang,
        localStorage.getItem('cv_language')
      ],
      [true, 'en', null]
    );
  });
});
