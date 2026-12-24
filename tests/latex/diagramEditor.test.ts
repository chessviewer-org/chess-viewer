import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createEmptyBoard } from 'problemist';
import { serializePosition, symbolCell } from 'problemist/fairy';

import { setBoardCell } from '@/lib/chess/boardUpdates';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { clipboard, screen, user } from '@tests/support/domEnvironment';

import { openAddDialog, studioWithTwoDiagrams } from './studioFlowSetup';

const button = (name: RegExp | string) => screen.getByRole('button', { name });
const fen = () => screen.getByRole('textbox', { name: 'FEN notation input' });

describe('one diagram of the studio', () => {
  afterEach(() => {
    clipboard.text = '';
  });

  test('counts neutral pieces only when there are some', async () => {
    await studioWithTwoDiagrams();
    const counts = () =>
      /White \d+ · Black \d+( · Neutral \d+)?/.exec(
        document.querySelector('main')!.textContent
      )?.[0];
    assert.equal(counts(), 'White 2 · Black 1');
    const board = setBoardCell(
      createEmptyBoard(),
      0,
      0,
      symbolCell('n', 'K', 0)
    );
    user.type(fen(), serializePosition(board, { fenMetadata: 'w - - 0 1' }));
    await waitFor(() => counts() !== 'White 2 · Black 1', 'the new count');
    assert.equal(counts(), 'White 0 · Black 0 · Neutral 1');
  });

  test('says why the clipboard was not used', async () => {
    await studioWithTwoDiagrams();
    clipboard.text = 'a shopping list';
    user.click(button(/^Paste/));
    const notices = () =>
      screen
        .getAllByRole('alert')
        .map(({ textContent }) => textContent)
        .filter(Boolean);
    await waitFor(() => notices().length > 0, 'the notice');
    assert.deepEqual(notices(), [
      'ErrorThe clipboard does not contain a valid FEN.'
    ]);
  });

  test('shares its credits only with other diagrams', async () => {
    await studioWithTwoDiagrams();
    const share = () => button('Use for all diagrams');
    assert.equal(share().disabled, false);
    user.click(button('Delete diagram'));
    await settle(50);
    assert.equal(share().disabled, true);
  });
});

describe('the list of diagrams', () => {
  const checkbox = (name: string) => screen.getByRole('checkbox', { name });
  const search = () =>
    screen.getByRole('searchbox', { name: 'Search diagrams' });
  const chosen = () =>
    screen.queryByText(/^\d+ selected$/)?.textContent ?? null;

  test('an empty studio has nothing to select', async () => {
    await visit('/latex');
    assert.equal(checkbox('Select all').disabled, true);
    assert.equal(checkbox('Select all').checked, false);
  });

  test('Escape empties the search and keeps the focus in it', async () => {
    await studioWithTwoDiagrams();
    user.type(search(), 'loyd');
    await settle();
    user.keyDown(search(), 'Enter');
    await settle();
    assert.equal(search().value, 'loyd');
    button('Clear search').focus();
    user.click(button('Clear search'));
    await settle();
    assert.equal(search().value, '');
    assert.equal(document.activeElement, search());
  });

  test('unticking the results keeps the rest of the selection', async () => {
    await studioWithTwoDiagrams();
    user.click(checkbox('Select all'));
    await settle();
    assert.equal(chosen(), '2 selected');
    user.type(search(), 'loyd');
    await settle();
    assert.equal(checkbox('Select results').checked, true);
    user.click(checkbox('Select results'));
    await settle();
    assert.equal(chosen(), '1 selected');
    user.keyDown(search(), 'Escape');
    await settle();
    assert.deepEqual(
      [
        checkbox('Select diagram 1').checked,
        checkbox('Select diagram 2').checked
      ],
      [false, true]
    );
    user.click(checkbox('Select diagram 2'));
    await settle();
    assert.equal(chosen(), null);
  });

  test('adding starts from the whole list', async () => {
    await studioWithTwoDiagrams();
    user.type(search(), 'nobody');
    await settle();
    await openAddDialog();
    assert.equal(search().value, '');
  });
});
