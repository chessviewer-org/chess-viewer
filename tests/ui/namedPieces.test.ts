import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { FairyCatalogue } from '@/modules/fairy/FairyCatalogue';

import { layout, render, screen, user } from '@tests/support/domEnvironment';

import './componentSetup';

const grid = () => screen.getByRole('toolbar', { name: 'Named fairy pieces' });
const names = () =>
  [...grid().querySelectorAll('button')].map((tile) =>
    tile.getAttribute('aria-label')
  );
const search = (text: string) =>
  user.type(
    screen.getByRole('searchbox', { name: 'Search named pieces' }),
    text
  );

function show() {
  render(
    h(FairyCatalogue, {
      color: 'w',
      selectedPiece: null,
      onSelect: () => {},
      onKeyboardPick: () => {}
    })
  );
}

describe('the named pieces', () => {
  const original = Object.getOwnPropertyDescriptor(
    globalThis,
    'getComputedStyle'
  )!;
  let columns = 8;
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(globalThis, 'getComputedStyle', {
      configurable: true,
      value: () => ({
        gridTemplateColumns: Array(columns).fill('1fr').join(' ')
      })
    });
  });
  afterEach(() =>
    Object.defineProperty(globalThis, 'getComputedStyle', original)
  );

  const measure = (next: number) => {
    columns = next;
    layout(grid(), { top: 0, left: 0, width: 100 * next, height: 200 });
  };

  test('fill two rows, or one when twelve fit side by side', () => {
    show();
    assert.equal(names().length, 16);
    measure(11);
    assert.equal(names().length, 22);
    measure(12);
    assert.equal(names().length, 12);
  });

  test('are paged with the arrow keys and searched from the first page', () => {
    show();
    const first = names();
    assert.equal(user.keyDown(grid(), 'ArrowRight'), false);
    const second = names();
    assert.equal(
      first.some((name) => second.includes(name)),
      false
    );
    assert.equal(document.activeElement, grid());
    user.keyDown(grid(), 'ArrowLeft');
    assert.deepEqual(names(), first);
    assert.equal(user.keyDown(grid(), 'ArrowDown'), true);
    assert.deepEqual(names(), first);
    user.keyDown(grid(), 'ArrowRight');
    search('r');
    const found = names();
    user.keyDown(grid(), 'ArrowRight');
    user.keyDown(grid(), 'ArrowLeft');
    assert.deepEqual(names(), found);
    search('');
    assert.deepEqual(names(), first);
  });

  test('of one family are shown and an empty search is explained', () => {
    show();
    const first = names();
    user.keyDown(grid(), 'ArrowRight');
    user.click(screen.getByRole('combobox', { name: 'Piece family' }));
    const family = screen.getAllByRole('option')[1]!;
    user.click(family);
    assert.notDeepEqual(names(), first);
    assert.equal(names().length > 0, true);
    assert.equal(document.body.textContent.includes('No pieces match'), false);
    search('zzzz');
    assert.deepEqual(names(), []);
    assert.match(document.body.textContent, /No pieces match “zzzz”/);
  });

  test('carry their attributes in the name and count them', () => {
    show();
    const plain = names()[0]!;
    const button = () => screen.getByRole('button', { name: /^Attributes/ });
    assert.equal(button().textContent, 'Attributes');
    assert.equal(button().hasAttribute('data-selected'), false);
    user.click(button());
    const box = screen
      .getByRole('group', { name: 'Attributes for named pieces' })
      .querySelector('button')!;
    user.click(box);
    assert.equal(button().textContent, 'Attributes1');
    assert.equal(button().hasAttribute('data-selected'), true);
    assert.equal(names()[0]!.length > plain.length, true);
    assert.equal(names()[0]!.endsWith(plain.replace('Place white ', '')), true);
    user.click(box);
    assert.equal(names()[0], plain);
  });
});
