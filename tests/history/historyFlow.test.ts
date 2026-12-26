import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
  clipboard.text = '';
});
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function tabs() {
  return screen.getAllByRole('tab').map((tab) => tab.textContent);
}

function card(title: string) {
  return screen.getByRole('heading', { name: title }).closest('.card')!;
}

function cardTitles() {
  return screen
    .getAllByRole('heading')
    .filter((heading) => heading.localName !== 'h1')
    .map((heading) => heading.textContent);
}

async function importFile(content: string) {
  user.click(screen.getByRole('button', { name: 'Import' }));
  user.upload(document.querySelector('input[type=file]')!, [
    new File([content], 'history.json', { type: 'application/json' })
  ]);
  await settle(100);
}

async function historyWithTwoPositions() {
  await visit('/fen-history');
  await importFile(
    JSON.stringify([
      { id: 1, fen: LOYD, title: 'Loyd study', createdAt: Date.now() - 1_000 },
      { id: 2, fen: START, createdAt: Date.now() - 2_000 }
    ])
  );
  await waitFor(() => tabs()[0] === 'Active (2)', 'the imported positions');
}

describe('FEN History', () => {
  test('imports positions and lists them as cards', async () => {
    await historyWithTwoPositions();
    assert.deepEqual(tabs(), ['Active (2)', 'Favorites (0)', 'Archive (0)']);
    assert.equal(screen.getByText('Imported: 2 positions.').localName, 'p');
    assert.equal(screen.getByText('2 positions').localName, 'p');
    assert.deepEqual(cardTitles(), ['Loyd study', 'Untitled position']);
    assert.equal(screen.getByText(LOYD).textContent, LOYD);
  });

  test('rejects a file that is not a history export', async () => {
    await historyWithTwoPositions();
    await importFile('{ not json');
    assert.equal(
      screen.getByText('That file is not a valid history export.').localName,
      'p'
    );
    await importFile('[{ "id": 9, "fen": "not a position" }]');
    assert.equal(
      screen.getByText('No valid positions were found in that file.').localName,
      'p'
    );
    assert.deepEqual(tabs(), ['Active (2)', 'Favorites (0)', 'Archive (0)']);
  });

  test('favourites a position and shows it under Favorites', async () => {
    await historyWithTwoPositions();
    user.click(
      card('Loyd study').querySelector('[aria-label="Add to favorites"]')!
    );
    await waitFor(() => tabs()[1] === 'Favorites (1)', 'the favourite count');
    user.click(screen.getByRole('tab', { name: 'Favorites (1)' }));
    await settle();
    assert.deepEqual(cardTitles(), ['Loyd study']);
  });

  test('brings an archived position back and opens one in the editor', async () => {
    await historyWithTwoPositions();
    user.click(card('Loyd study').querySelector('[aria-label="Archive"]')!);
    await waitFor(() => tabs()[0] === 'Active (1)', 'the archived position');
    user.click(screen.getByRole('tab', { name: /^Archive/ }));
    await settle(50);
    user.click(screen.getByRole('button', { name: 'Reactivate' }));
    await waitFor(() => tabs()[0] === 'Active (2)', 'the returned position');
    user.click(screen.getByRole('tab', { name: /^Active/ }));
    await settle(50);
    user.click(
      [...card('Loyd study').querySelectorAll('button')].find(
        (button) => button.textContent === 'Load'
      )!
    );
    const input = () =>
      screen.queryByRole('textbox', { name: 'FEN notation input' });
    await waitFor(() => input()?.value === LOYD, 'the loaded position');
    assert.equal(window.location.pathname, '/');
  });

  test('archives a position and deletes it from the archive after confirming', async () => {
    await historyWithTwoPositions();
    user.click(card('Loyd study').querySelector('[aria-label="Archive"]')!);
    await waitFor(() => tabs()[2] === 'Archive (1)', 'the archived position');
    assert.equal(tabs()[0], 'Active (1)');
    user.click(screen.getByRole('tab', { name: 'Archive (1)' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = await waitFor(
      () => screen.queryByRole('dialog') ?? screen.queryByRole('alertdialog'),
      'the delete confirmation'
    );
    const confirm = [...dialog.querySelectorAll('button')].find((button) =>
      /delete/i.test(button.textContent)
    )!;
    user.click(confirm);
    await waitFor(() => tabs()[2] === 'Archive (0)', 'the deletion');
    assert.deepEqual(tabs(), ['Active (1)', 'Favorites (0)', 'Archive (0)']);
  });

  test('edits the title, notes and tags of a position', async () => {
    await historyWithTwoPositions();
    user.click(
      card('Untitled position').querySelector('[aria-label="Edit details"]')!
    );
    const dialog = await waitFor(
      () => screen.queryByRole('dialog'),
      'the editor'
    );
    const [title, tag] = [...dialog.querySelectorAll('input')];
    user.type(title!, 'Opening array');
    user.type(dialog.querySelector('textarea')!, 'Both sides to castle.');
    user.type(tag!, 'openings');
    user.keyDown(tag!, 'Enter');
    await settle();
    user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => !screen.queryByRole('dialog'), 'the editor to close');
    assert.deepEqual(cardTitles(), ['Opening array', 'Loyd study']);
    assert.deepEqual(
      screen
        .getAllByText('openings')
        .map((element) => element.className)
        .sort(),
      ['', 'tag']
    );
  });

  test('copies a FEN and exports the selection', async () => {
    await historyWithTwoPositions();
    user.click(
      card('Loyd study').querySelector('[aria-label="Copy FEN to clipboard"]')!
    );
    await waitFor(() => clipboard.text === LOYD, 'the copied FEN');
    user.click(screen.getByRole('button', { name: 'Select all' }));
    await settle();
    assert.equal(screen.getByText('2 selected').localName, 'p');
    user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => downloads.length === 1, 'the export download');
    assert.equal(downloads[0]!.name, 'chessviewer-history.json');
    const payload = JSON.parse(await downloads[0]!.blob!.text()) as {
      app: string;
      entries: Array<{ fen: string }>;
    };
    assert.equal(payload.app, 'chessviewer-history');
    assert.deepEqual(
      payload.entries.map((entry) => entry.fen).sort(),
      [LOYD, START].sort()
    );
  });
});

describe('FEN History filters', () => {
  async function choose(select: string, option: string) {
    user.click(screen.getByRole('combobox', { name: select }));
    await settle();
    user.click(screen.getByRole('option', { name: option }));
    await settle();
  }

  test('searches titles and FEN text', async () => {
    await historyWithTwoPositions();
    const search = screen.getByRole('textbox', { name: 'Search history' });
    user.type(search, 'loyd');
    await settle();
    assert.deepEqual(cardTitles(), ['Loyd study']);
    user.type(search, 'pppppppp');
    await settle();
    assert.deepEqual(cardTitles(), ['Untitled position']);
  });

  test('sorts by title and filters by position type', async () => {
    await visit('/fen-history');
    await importFile(
      JSON.stringify([
        {
          id: 1,
          fen: LOYD,
          title: 'Zugzwang study',
          createdAt: Date.now() - 1_000
        },
        {
          id: 2,
          fen: START,
          title: 'Loyd study',
          createdAt: Date.now() - 2_000
        }
      ])
    );
    await waitFor(() => tabs()[0] === 'Active (2)', 'the imported positions');
    assert.deepEqual(cardTitles(), ['Zugzwang study', 'Loyd study']);
    await choose('Sort order', 'Title A–Z');
    assert.equal(
      screen.getByRole('combobox', { name: 'Sort order' }).textContent,
      'Title A–Z'
    );
    assert.deepEqual(cardTitles(), ['Loyd study', 'Zugzwang study']);
    await choose('Filter by type', 'Fairy');
    assert.deepEqual(cardTitles(), []);
    await choose('Filter by type', 'Standard');
    assert.deepEqual(cardTitles(), ['Loyd study', 'Zugzwang study']);
  });

  test('filters by tag', async () => {
    await visit('/fen-history');
    await importFile(
      JSON.stringify([
        {
          id: 1,
          fen: LOYD,
          title: 'Loyd study',
          tags: ['mate'],
          createdAt: Date.now() - 1_000
        },
        { id: 2, fen: START, createdAt: Date.now() - 2_000 }
      ])
    );
    await waitFor(() => tabs()[0] === 'Active (2)', 'the imported positions');
    await choose('Filter by tag', 'mate');
    assert.deepEqual(cardTitles(), ['Loyd study']);
    await choose('Filter by tag', 'All Tags');
    assert.deepEqual(cardTitles(), ['Loyd study', 'Untitled position']);
  });
});
