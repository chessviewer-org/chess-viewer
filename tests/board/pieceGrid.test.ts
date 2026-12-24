import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { PieceGridShared } from '@/modules/appearance/ColorPicker/components/PieceGridShared';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal } from '@tests/support/globals';

const sets = Array.from({ length: 10 }, (_, index) => ({
  id: `s${index}`,
  name: `Set ${index}`
})) as never;

let columns = 4;
let resize = () => {};
let observed: string[] = [];

beforeEach(() => {
  columns = 4;
  observed = [];
  const original = globalThis.getComputedStyle;
  stubGlobal('getComputedStyle', (element: Element) =>
    Object.assign(Object.create(original(element)) as object, {
      gridTemplateColumns: Array.from({ length: columns }, () => '50px').join(
        ' '
      )
    })
  );
  stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe(target: Element) {
        observed.push(target.className);
      }
      disconnect() {}
    }
  );
});
afterEach(() => {
  cleanup();
  restoreStubs();
});

const toolbar = () => screen.getByRole('toolbar');
const names = () =>
  [...toolbar().querySelectorAll('button')].map(
    ({ textContent }) => textContent
  );
const tiers = () =>
  [...toolbar().querySelectorAll('.slot')].map((slot) =>
    slot.getAttribute('data-tier')
  );

function show(rows?: number) {
  const chosen: string[] = [];
  const grid = (resetKey: string) =>
    h(PieceGridShared, {
      sets,
      resetKey,
      pieceStyle: 's1',
      onSelect: (id: string) => void chosen.push(id),
      ...(rows === undefined ? {} : { rows })
    });
  const view = render(grid('a'));
  return { chosen, reset: () => view.rerender(grid('b')) };
}

describe('the piece sets', () => {
  test('fill two rows and keep empty places on the last page', () => {
    const { chosen } = show();
    assert.equal(names().length, 8);
    assert.deepEqual(tiers(), Array(8).fill(null));
    user.click(screen.getByRole('button', { name: 'Set 3' }));
    assert.deepEqual(chosen, ['s3']);
    assert.deepEqual(
      ['Set 0', 'Set 1'].map((name) =>
        screen.getByRole('button', { name }).getAttribute('aria-pressed')
      ),
      ['false', 'true']
    );
    user.keyDown(toolbar(), 'ArrowRight');
    assert.deepEqual(names(), ['Set 8', 'Set 9']);
    assert.equal(toolbar().querySelectorAll('.placeholder').length, 6);
  });

  test('are 44 pixels large and reached with the keyboard', () => {
    show();
    assert.equal(toolbar().getAttribute('tabindex'), '0');
    const image = toolbar().querySelector('img')!;
    assert.deepEqual(
      ['width', 'height', 'alt'].map((name) => image.getAttribute(name)),
      ['44', '44', 'Set 0']
    );
    assert.equal(
      document
        .querySelector('[aria-label="Piece set pages"] [aria-current="page"]')
        ?.getAttribute('aria-label'),
      'Page 1 of 2'
    );
  });

  test('the arrows turn the pages and wrap around', () => {
    show();
    assert.equal(user.keyDown(toolbar(), 'ArrowLeft'), false);
    assert.deepEqual(names(), ['Set 8', 'Set 9']);
    assert.equal(user.keyDown(toolbar(), 'ArrowRight'), false);
    assert.equal(names().length, 8);
    assert.equal(user.keyDown(toolbar(), 'Tab'), true);
    assert.equal(names()[0], 'Set 0');
  });

  test('places beyond a narrow screen carry the width they need', () => {
    columns = 7;
    show(1);
    const places = [null, null, null, null, 'sm', 'sm', 'lg'];
    assert.deepEqual(tiers(), places);
    user.keyDown(toolbar(), 'ArrowRight');
    assert.equal(names().length, 3);
    assert.deepEqual(tiers(), places);
  });

  test('one page needs no page buttons', () => {
    columns = 5;
    show();
    assert.equal(names().length, 10);
    assert.equal(screen.queryByRole('navigation'), null);
  });

  test('a new list starts at its first page, a new width does not', () => {
    const { reset } = show(1);
    user.keyDown(toolbar(), 'ArrowRight');
    assert.equal(names()[0], 'Set 4');
    columns = 3;
    actSync(resize);
    assert.deepEqual(names(), ['Set 3', 'Set 4', 'Set 5']);
    reset();
    assert.deepEqual(names(), ['Set 0', 'Set 1', 'Set 2']);
    assert.deepEqual(observed, ['grid']);
  });
});
