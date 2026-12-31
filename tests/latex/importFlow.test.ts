import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { downloads, screen, user } from '@tests/support/domEnvironment';

import { projectItem } from './projectMenu';
import {
  diagramCount,
  diagramRows,
  LOYD,
  openAddDialog,
  START,
  studioWithTwoDiagrams
} from './studioFlowSetup';

describe('LaTeX Studio PGN import', () => {
  const GAME =
    '[White "Anderssen"]\n[Black "Kieseritzky"]\n1. e4 e5 2. Nf3 (2. Bc4) Nc6 *';

  function status() {
    return screen.getByRole('dialog').querySelector('[role="status"]')!
      .textContent;
  }

  async function pgnDialog() {
    await visit('/latex');
    await openAddDialog();
    user.click(screen.getByRole('button', { name: 'PGN' }));
    await settle();
    user.type(screen.getByRole('textbox', { name: 'PGN games' }), GAME);
    await settle(400);
  }

  test('counts the positions each import mode produces', async () => {
    await pgnDialog();
    const counts: string[] = [];
    for (const mode of ['Final', 'Main line', 'All variations']) {
      user.click(screen.getByRole('button', { name: mode }));
      await settle(400);
      counts.push(status());
    }
    user.click(screen.getByLabelText('Include starting positions'));
    await settle(400);
    counts.push(status());
    assert.deepEqual(counts, [
      'Recognised: 1 position',
      'Recognised: 4 positions',
      'Recognised: 5 positions',
      'Recognised: 6 positions'
    ]);
  });

  test('rejects an illegal game and keeps adding disabled', async () => {
    await pgnDialog();
    const box = screen.getByRole('textbox', { name: 'PGN games' });
    user.type(box, '1. e4 e5 2. Ke3 *');
    await settle(400);
    assert.equal(status(), 'Illegal or ambiguous PGN move: Ke3');
    assert.equal(box.getAttribute('aria-invalid'), 'true');
    const submit = screen
      .getByRole('dialog')
      .querySelector('button[type="submit"]')!;
    assert.equal(submit.textContent, 'Add diagram');
    assert.equal(submit.disabled, true);
  });

  test('adds the main line as one diagram per move', async () => {
    await pgnDialog();
    user.click(screen.getByRole('button', { name: 'Main line' }));
    await settle(400);
    user.click(screen.getByRole('button', { name: 'Add 4 diagrams' }));
    await waitFor(() => diagramCount() === '4 / 100', 'the game positions');
    assert.equal(screen.queryByRole('dialog'), null);
  });

  test('a .pgn file switches the dialog to PGN', async () => {
    await visit('/latex');
    await openAddDialog();
    user.upload(screen.getByLabelText('Open a file of positions'), [
      new File([GAME], 'game.pgn', { type: 'application/x-chess-pgn' })
    ]);
    await waitFor(
      () => screen.queryByRole('textbox', { name: 'PGN games' }),
      'the PGN box'
    );
    assert.equal(
      screen.getByRole('button', { name: 'PGN' }).getAttribute('aria-pressed'),
      'true'
    );
    assert.equal(
      screen.getByRole('textbox', { name: 'PGN games' }).value,
      GAME
    );
  });

  test('skipped lines are counted next to the recognised positions', async () => {
    await visit('/latex');
    const box = await openAddDialog();
    user.type(box, `${LOYD}\nnot a fen\n${START}`);
    await settle(400);
    assert.equal(status(), 'Recognised: 2 positions · Skipped: 1 invalid line');
  });

  test('Starting position adds the initial setup at once', async () => {
    await visit('/latex');
    await openAddDialog();
    user.click(screen.getByRole('button', { name: 'Starting position' }));
    await waitFor(() => diagramCount() === '1 / 100', 'the starting diagram');
    assert.deepEqual(diagramRows(), [
      '1Diagram 1(16+16)White to moveNo credits yet'
    ]);
  });
});

describe('LaTeX Studio diagram search', () => {
  function searchBox() {
    return screen.getByRole('searchbox', { name: 'Search diagrams' });
  }

  function listStatus() {
    return screen.getByText(/^\d+ found$/).textContent;
  }

  test('filters by author and selects only the results', async () => {
    await studioWithTwoDiagrams();
    user.type(searchBox(), 'loyd');
    await settle();
    assert.equal(listStatus(), '1 found');
    assert.deepEqual(diagramRows(), [
      '1Sam Loyd#2(2+1)White to moveChess Monthly 1857'
    ]);
    user.click(screen.getByRole('checkbox', { name: 'Select results' }));
    await settle();
    assert.equal(screen.getByText(/^\d+ selected$/).textContent, '1 selected');
    user.keyDown(searchBox(), 'Escape');
    await settle();
    assert.equal(searchBox().value, '');
    assert.equal(screen.queryByText(/^\d+ found$/), null);
    assert.equal(diagramRows().length, 2);
    assert.equal(
      screen.getByRole('checkbox', { name: 'Select all' }).checked,
      false
    );
    user.click(screen.getByRole('checkbox', { name: 'Select diagram 2' }));
    await settle();
    assert.equal(
      screen.getByRole('checkbox', { name: 'Select all' }).checked,
      true
    );
    user.click(screen.getByRole('checkbox', { name: 'Select diagram 1' }));
    await settle();
    assert.equal(screen.getByText(/^\d+ selected$/).textContent, '1 selected');
  });

  test('an empty result offers to clear the search', async () => {
    await studioWithTwoDiagrams();
    user.type(searchBox(), 'nobody');
    await settle();
    assert.equal(listStatus(), '0 found');
    assert.match(
      document.querySelector('main')!.textContent,
      /No diagrams foundTry another author, stipulation or FEN\./
    );
    assert.equal(
      screen.getByRole('checkbox', { name: 'Select results' }).disabled,
      true
    );
    const clears = screen.getAllByRole('button', { name: 'Clear search' });
    assert.equal(clears.length, 2);
    user.click(clears[1]!);
    await settle();
    assert.equal(searchBox().value, '');
    assert.equal(document.activeElement, searchBox());
    assert.equal(diagramRows().length, 2);
  });
});

describe('LaTeX Studio document settings', () => {
  async function savedSettings() {
    user.click(screen.getByRole('tab', { name: 'Export' }));
    await settle(100);
    user.click(projectItem('Save project'));
    await waitFor(() => downloads.length === 1, 'the project download');
    return (
      JSON.parse(await downloads[0]!.blob!.text()) as {
        settings: Record<string, unknown>;
      }
    ).settings;
  }

  test('document output settings are kept in the project', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('tab', { name: 'Document' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Document' }));
    await settle();
    user.type(screen.getByLabelText('Title'), 'Loyd problems');
    user.type(screen.getByLabelText('Document author'), 'Ada');
    user.click(screen.getByRole('button', { name: 'Letter' }));
    user.click(screen.getByRole('button', { name: '12 pt' }));
    user.click(screen.getByRole('button', { name: 'Book' }));
    user.type(screen.getByRole('slider', { name: /^Margin/ }), '30');
    user.click(screen.getByRole('switch', { name: /^Number the diagrams/ }));
    user.click(screen.getByRole('switch', { name: /^Solutions section/ }));
    await settle();
    const settings = await savedSettings();
    assert.deepEqual(
      [
        'mode',
        'title',
        'documentAuthor',
        'paper',
        'fontSize',
        'documentClass',
        'marginMm'
      ].map((key) => settings[key]),
      ['document', 'Loyd problems', 'Ada', 'letter', 12, 'book', 30]
    );
  });

  test('coordinate switches depend on the board style', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('tab', { name: 'Document' }));
    await settle();
    assert.match(
      document.querySelector('main')!.textContent,
      /Problem diagrams always print White at the bottom/
    );
    user.click(screen.getByRole('radio', { name: /^Annotated board/ }));
    await settle();
    const switches = {
      showCoords: /^Coordinates/,
      showMover: /^Side-to-move marker/,
      pieceCount: /^Piece count/
    };
    const before = Object.values(switches).map((name) =>
      screen.getByRole('switch', { name }).getAttribute('aria-checked')
    );
    for (const name of Object.values(switches))
      user.click(screen.getByRole('switch', { name }));
    await settle();
    const after = Object.values(switches).map((name) =>
      screen.getByRole('switch', { name }).getAttribute('aria-checked')
    );
    assert.deepEqual(
      after,
      before.map((value) => String(value !== 'true'))
    );
    const settings = await savedSettings();
    assert.deepEqual(
      Object.keys(switches).map((key) => String(settings[key])),
      after
    );
  });
});
