import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { FairySymbolPalette } from '@/modules/fairy/SymbolPalette/FairySymbolPalette';

import { render, screen, user } from '@tests/support/domEnvironment';

import './componentSetup';

function show(selectedPiece: string | null = null) {
  const picked: string[] = [];
  const styled: string[] = [];
  render(
    h(
      BoardAppearanceProvider,
      null,
      h(FairySymbolPalette, {
        pieceStyle: 'cburnett',
        selectedPiece,
        onSelect: (piece: string) => void styled.push(piece),
        onKeyboardPick: (piece: string) => void picked.push(piece)
      })
    )
  );
  return { picked, styled };
}

const press = (key: string, shiftKey = false) =>
  user.keyDown(document.body, key, { shiftKey });
const pages = () => screen.getByRole('toolbar').getAttribute('aria-label');
const angle = () => screen.getByLabelText('Rotation in degrees');
const FIRST = 'White and black pieces';
const SECOND = 'Neutral pieces and markers';

describe('the symbol palette', () => {
  beforeEach(() => localStorage.clear());

  test('starts with the upright pieces of both colours', () => {
    show();
    assert.equal(pages(), FIRST);
    assert.equal(angle().value, '0');
    assert.equal(
      screen
        .getAllByRole('tab')
        .find((tab) => tab.getAttribute('aria-selected') === 'true')
        ?.id.endsWith('-symbols-tab'),
      true
    );
  });

  test('follows a piece picked with the keyboard to its page', () => {
    const { picked } = show();
    press('1');
    assert.equal(pages(), FIRST);
    press('7');
    assert.equal(pages(), SECOND);
    press('2');
    assert.equal(pages(), FIRST);
    press('c');
    assert.equal(pages(), FIRST);
    press('c');
    assert.equal(pages(), SECOND);
    assert.deepEqual(picked, ['K', 'wC', 'Q', 'q', 'nQ']);
  });

  test('takes over the turn and the colour of a piece picked with the keyboard', () => {
    const { picked } = show();
    press('1');
    press('r');
    assert.equal(angle().value, '90');
    press('c');
    press('7');
    assert.deepEqual(picked, ['K', 'wK90', 'bK90', 'bC']);
    const color = () =>
      screen
        .getAllByRole('radio')
        .filter((option) => option.getAttribute('aria-checked') === 'true')
        .map((option) => option.getAttribute('aria-label'));
    assert.equal(color().includes('Black'), true);
    user.click(screen.getAllByRole('tab')[1]!);
    assert.deepEqual(color(), ['Black']);
  });

  test('leaving the angle turns to the nearest quarter', () => {
    show();
    for (const [typed, turned] of [
      ['50', '90'],
      ['44', '0'],
      ['-90', '270'],
      ['360', '0'],
      ['630', '270'],
      ['', '270']
    ] as const) {
      angle().focus();
      user.type(angle(), typed);
      user.keyDown(angle(), 'Enter');
      assert.equal(angle().value, turned);
    }
  });

  test('a finished angle leaves nothing behind for the steps', () => {
    show();
    user.type(angle(), '90');
    user.click(screen.getByRole('button', { name: 'Decrease rotation' }));
    assert.equal(angle().value, '0');
    assert.equal(
      screen.getByRole('button', { name: 'Decrease rotation' }).disabled,
      true
    );
  });

  test('an unfinished angle is dropped by the next step', () => {
    show();
    user.type(angle(), '45');
    assert.equal(angle().value, '45');
    user.click(screen.getByRole('button', { name: 'Increase rotation' }));
    assert.equal(angle().value, '90');
    user.type(angle(), '');
    user.click(screen.getByRole('button', { name: 'Increase rotation' }));
    assert.equal(angle().value, '180');
  });
});
