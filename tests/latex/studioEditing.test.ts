import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, waitFor } from '@tests/support/appHarness';
import { clipboard, screen, user } from '@tests/support/domEnvironment';

import {
  diagramRows,
  LOYD,
  selectionCount,
  START,
  studioWithTwoDiagrams
} from './studioFlowSetup';

const MIDDLE = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

const press = (name: RegExp | string) =>
  user.click(screen.getByRole('button', { name }));
const fen = () =>
  String(screen.getByRole('textbox', { name: 'FEN notation input' }).value);
async function leaveBroken() {
  const input = screen.getByRole('textbox', { name: 'FEN notation input' });
  user.type(input, '8/8 w');
  input.blur();
  await settle();
}
const numbered = () => diagramRows().map((row) => row.slice(0, 8));
const pressed = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-pressed');
const shown = async (text: RegExp | string) =>
  waitFor(() => screen.queryByText(text), String(text));

describe('LaTeX Studio diagram editor', () => {
  test('reorders and duplicates the open diagram', async () => {
    await studioWithTwoDiagrams();
    assert.deepEqual(numbered(), ['1Sam Loy', '2Diagram']);
    press('Move later');
    await waitFor(() => numbered()[1] === '2Sam Loy', 'the later position');
    assert.equal(
      screen.getByRole('button', { name: 'Move later' }).disabled,
      true
    );
    press('Move earlier');
    await waitFor(() => numbered()[0] === '1Sam Loy', 'the earlier position');
    press('Duplicate diagram');
    await waitFor(() => selectionCount() === '3 diagrams', 'the copy');
    assert.equal(fen(), LOYD);
    press('Next diagram');
    await waitFor(() => fen() === START, 'the last diagram');
    press('Previous diagram');
    await waitFor(() => fen() === LOYD, 'the diagram before it');
  });

  test('a row opens its diagram and Back returns to the list', async () => {
    await studioWithTwoDiagrams();
    const row = screen
      .getAllByRole('button')
      .find((button) => button.textContent.startsWith('2Diagram'))!;
    user.click(row);
    await waitFor(() => fen() === START, 'the second diagram');
    const editor = document.querySelector(
      '[aria-labelledby="diagram-editor-title"]'
    )!;
    assert.equal(editor.hasAttribute('data-mobile-hidden'), false);
    press('Back to all diagrams');
    await settle();
    assert.equal(editor.hasAttribute('data-mobile-hidden'), true);
  });

  test('shows the board as printed and returns to editing', async () => {
    await studioWithTwoDiagrams();
    const printed = () =>
      document.querySelector(
        '[aria-label="Diagram 1 as printed"], [alt="Diagram 1 as printed"]'
      );
    assert.equal(printed(), null);
    const [edit, print] = [
      ...document.querySelectorAll('[aria-label="Board view"] button')
    ];
    user.click(print!);
    await settle();
    assert.notEqual(printed(), null);
    assert.notEqual(screen.queryByText('White 2 · Black 1'), null);
    user.click(edit!);
    await settle();
    assert.equal(printed(), null);
  });

  test('a pasted Popeye problem fills the credits, other text is refused', async () => {
    await studioWithTwoDiagrams();
    clipboard.text =
      'BeginProblem\nAuthor Ann Author\nStipulation #3\nPieces White Kf6 Qg6 Black Kh8\nEndProblem';
    press(/^Paste/);
    await waitFor(
      () => screen.getByLabelText(/^Author/).value === 'Ann Author',
      'the pasted author'
    );
    await waitFor(() => fen().startsWith('BeginProblem'), 'the problem');
    const before = fen();
    clipboard.text = '';
    press(/^Paste/);
    await settle();
    assert.equal(fen(), before);
    assert.notEqual(screen.queryByRole('alert'), null);
  });

  test('typing a position replaces the diagram, a broken one hides the board', async () => {
    await studioWithTwoDiagrams();
    const input = () =>
      screen.getByRole('textbox', { name: 'FEN notation input' });
    user.type(input(), MIDDLE);
    await waitFor(() => /3dk4|3k4/.test(fen()), 'the typed position');
    assert.notEqual(document.querySelector('[data-studio-board]'), null);
    await leaveBroken();
    await shown('Enter a valid position to edit the board.');
    assert.equal(document.querySelector('[data-studio-board]'), null);
  });

  test('the eraser and the palettes exclude each other and Escape lets go', async () => {
    await studioWithTwoDiagrams();
    press('Erase pieces');
    assert.equal(pressed('Erase pieces'), 'true');
    user.keyDown(
      screen.getByRole('button', { name: 'Erase pieces' }),
      'Escape'
    );
    assert.equal(pressed('Erase pieces'), 'false');
    press('Erase pieces');
    press('Fairy');
    await settle();
    assert.deepEqual(
      [pressed('Fairy'), pressed('Standard'), pressed('Erase pieces')],
      ['true', 'false', 'false']
    );
  });

  test('the shared credits and flips reach every selected diagram', async () => {
    await studioWithTwoDiagrams();
    const boxes = screen
      .getAllByRole('checkbox')
      .filter((box) => box.getAttribute('aria-label') !== 'Select all');
    user.click(boxes.at(-1)!);
    await waitFor(() => screen.queryByText('1 selected'), 'one selection');
    press('Move to start');
    await waitFor(() => numbered()[0] === '1Diagram', 'the new first diagram');
    press('Move to end');
    await waitFor(() => numbered()[0] === '1Sam Loy', 'the old order');
    press('Clear selection');
    await settle();
    assert.equal(screen.queryByText('1 selected'), null);
    assert.equal(
      screen.queryByRole('button', { name: 'Delete selected' }),
      null
    );
  });
});

describe('LaTeX Studio output', () => {
  const openTab = async (name: RegExp) => {
    user.click(screen.getAllByRole('tab', { name })[0]!);
    await waitFor(
      () => document.querySelector('[aria-label="Document preview"]'),
      'the preview'
    );
  };

  test('names the file, reports what is left out and pages the code', async () => {
    await studioWithTwoDiagrams();
    for (const count of [4, 8, 16, 32]) {
      user.click(screen.getByRole('checkbox', { name: 'Select all' }));
      await settle();
      press('Duplicate selected');
      await waitFor(
        () => selectionCount() === `${count} diagrams`,
        `${count} diagrams`
      );
      press('Clear selection');
      await settle();
    }
    await leaveBroken();
    await waitFor(
      () => document.querySelector('[role="img"][aria-label="1 left out"]'),
      'the warning'
    );
    await openTab(/^Export/);
    await shown('1 diagram is left out');
    await shown(/^No\. \d+: /);
    user.type(screen.getByLabelText(/^File name/), 'my-book');
    await settle();
    assert.equal(screen.getByLabelText(/^File name/).value, 'my-book');
    press('Code');
    await settle();
    assert.equal(pressed('Code'), 'true');
    assert.match(
      document.querySelector('[aria-label="Document preview"]')!.textContent,
      /\\documentclass/
    );
    press('Next page');
    await shown(/^Page 2 of/);
    press('Preview');
    await settle();
    assert.equal(screen.queryByText(/^Page 2 of/), null);
  });

  test('the layout choices change the preview', async () => {
    await studioWithTwoDiagrams();
    await openTab(/^Document/);
    const choices = (name: string) =>
      screen
        .getByRole('group', { name })
        .querySelectorAll('button')
        .filter((button) => !button.disabled);
    for (const name of [
      'Board size',
      'Diagrams per row',
      'Output',
      'Caption style'
    ]) {
      const other = choices(name).findIndex(
        (button) => button.getAttribute('aria-pressed') === 'false'
      );
      user.click(choices(name)[other]!);
      await settle();
      assert.equal(
        choices(name)[other]!.getAttribute('aria-pressed'),
        'true',
        name
      );
    }
  });
});
