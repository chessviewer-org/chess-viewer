import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { createElement as h } from 'react';

import { PositionDetails } from '@/modules/editor/components/PositionDetails';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

const FEN = '4k2r/8/8/3p4/4P3/8/8/R3K3 w Qk d6 7 23';

let applied: string[] = [];
let closed = 0;

function open(fen = FEN) {
  render(
    h(PositionDetails, {
      fen,
      board: parseFEN(fen),
      onApply: (metadata: string) => applied.push(metadata),
      onClose: () => {
        closed++;
      }
    })
  );
}

const button = (name: string) => screen.getByRole('button', { name });

function rights() {
  return screen
    .getAllByRole('checkbox')
    .map((box) => [
      box.closest('label')!.textContent.trim(),
      (box as unknown as { checked: boolean }).checked,
      box.disabled
    ]);
}

describe('position details dialog', () => {
  beforeEach(() => {
    applied = [];
    closed = 0;
  });
  afterEach(cleanup);

  test('shows the rights of the position and disables impossible ones', () => {
    open();
    assert.deepEqual(rights(), [
      ['White kingside', false, true],
      ['White queenside', true, false],
      ['Black kingside', true, false],
      ['Black queenside', false, true]
    ]);
    assert.equal(button('White').getAttribute('aria-pressed'), 'true');
    assert.equal(button('Apply').disabled, true);
  });

  test('changing the side clears the en passant square', () => {
    open();
    user.click(button('Black'));
    assert.equal(button('Apply').disabled, false);
    user.click(button('Apply'));
    assert.deepEqual(applied, ['b Qk - 7 23']);
    const selected = () =>
      screen
        .getAllByRole('option')
        .filter((option) => option.getAttribute('aria-selected') === 'true')
        .map(({ textContent }) => textContent);
    assert.deepEqual(selected(), ['None']);
    user.click(button('White'));
    assert.deepEqual(selected(), ['d6']);
    assert.equal(button('Apply').disabled, true);
  });

  test('choosing the current side again changes nothing', () => {
    open();
    user.click(button('White'));
    assert.equal(button('Apply').disabled, true);
  });

  test('removes and restores a castling right', () => {
    open();
    const queenside = screen.getAllByRole('checkbox')[1]!;
    user.click(queenside);
    user.click(button('Apply'));
    user.click(queenside);
    assert.equal(button('Apply').disabled, true);
    assert.deepEqual(applied, ['w k d6 7 23']);
  });

  test('offers only legal en passant squares', () => {
    open();
    const options = screen
      .getAllByRole('option')
      .map((option) => option.textContent);
    assert.deepEqual(options, ['None', 'd6']);
    user.click(screen.getByRole('option', { name: 'None' }));
    user.click(button('Apply'));
    assert.deepEqual(applied, ['w Qk - 7 23']);
  });

  test('explains the fields only for a Popeye problem', () => {
    const note = /These fields are saved with the diagram\./;
    open();
    assert.equal(screen.getAllByText(note).length, 0);
    cleanup();
    open(
      'BeginProblem\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem'
    );
    assert.equal(screen.getAllByText(note).length, 1);
  });

  test('Cancel and Escape close without applying', () => {
    open();
    user.click(button('Cancel'));
    assert.equal(closed, 1);
    user.keyDown(document.body, 'a');
    user.keyDown(document.body, 'Escape', { isComposing: true });
    assert.equal(closed, 1);
    let heard = 0;
    const listen = () => void heard++;
    window.addEventListener('keydown', listen);
    assert.equal(user.keyDown(document.body, 'Escape'), false);
    assert.equal(user.keyDown(document.body, 'a'), true);
    window.removeEventListener('keydown', listen);
    assert.equal(heard, 0);
    assert.equal(closed, 2);
    assert.deepEqual(applied, []);
  });
});
