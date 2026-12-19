import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { StudioPosition } from '@/views/latex/utils/latexProject';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import {
  clipboard,
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';

import {
  diagramRows,
  LOYD,
  openAddDialog,
  selectionCount,
  START,
  studioWithTwoDiagrams
} from './studioFlowSetup';

describe('LaTeX Studio diagrams', () => {
  test('adds a FEN list with credits and opens the first diagram', async () => {
    await studioWithTwoDiagrams();
    assert.equal(
      screen.getByRole('tab', { name: /^Diagrams/ }).textContent,
      'Diagrams2'
    );
    assert.equal(selectionCount(), '2 diagrams');
    assert.deepEqual(diagramRows(), [
      '1Sam Loyd#2(2+1)White to moveChess Monthly 1857',
      '2Diagram 2(16+16)White to moveNo credits yet'
    ]);
    assert.equal(screen.getByLabelText('Stipulation').value, '#2');
    assert.equal(screen.getByLabelText(/^Author/).value, 'Sam Loyd');
    assert.equal(screen.getByLabelText('Source').value, 'Chess Monthly 1857');
    assert.equal(
      screen.getByRole('textbox', { name: 'FEN notation input' }).value,
      LOYD
    );
  });

  test('reports a line that is not a position and keeps adding disabled', async () => {
    await visit('/latex');
    user.type(await openAddDialog(), 'not a fen');
    await waitFor(
      () => screen.queryByText('The board must have 8 ranks.'),
      'the parse error'
    );
    assert.equal(
      screen.getAllByRole('button', { name: 'Add diagram' }).at(-1)!.disabled,
      true
    );
  });

  test('editing the author updates the list caption', async () => {
    await studioWithTwoDiagrams();
    user.type(screen.getByLabelText(/^Author/), 'Samuel Loyd');
    await waitFor(
      () => diagramRows()[0]?.includes('Samuel Loyd'),
      'the renamed caption'
    );
    assert.equal(
      diagramRows()[0],
      '1Samuel Loyd#2(2+1)White to moveChess Monthly 1857'
    );
  });

  test('moves between diagrams, deletes one and undoes the deletion', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('button', { name: 'Next diagram' }));
    await settle();
    assert.equal(
      screen.getByRole('textbox', { name: 'FEN notation input' }).value,
      START
    );
    user.click(screen.getByRole('button', { name: 'Delete diagram' }));
    await waitFor(() => selectionCount() === '1 diagram', 'one diagram left');
    assert.deepEqual(diagramRows(), [
      '1Sam Loyd#2(2+1)White to moveChess Monthly 1857'
    ]);
    user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(
      () => selectionCount() === '2 diagrams',
      'the restored diagram'
    );
    assert.equal(diagramRows().length, 2);
  });

  test('select all offers the bulk actions and duplicates every diagram', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await settle();
    assert.equal(
      screen.getByRole('button', { name: 'Flip selected' }).disabled,
      true
    );
    for (const action of [
      'Edit credits',
      'Move to start',
      'Move to end',
      'Delete selected'
    ])
      assert.equal(
        screen.getByRole('button', { name: action }).disabled,
        false
      );
    user.click(screen.getByRole('button', { name: 'Duplicate selected' }));
    await waitFor(() => selectionCount() === '4 diagrams', 'the duplicates');
    user.click(screen.getByRole('button', { name: 'Clear selection' }));
    await settle();
    assert.equal(
      screen.queryByRole('button', { name: 'Delete selected' }),
      null
    );
  });
});

describe('LaTeX Studio export', () => {
  test('summarises the document and downloads the project file', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('tab', { name: 'Export' }));
    await settle(100);
    const main = document.querySelector('main')!.textContent;
    assert.match(main, /Diagrams2Lines\d+KB\d+File name\.tex/);
    assert.match(main, /pdflatex chess-diagrams\.tex/);
    user.click(screen.getByRole('button', { name: 'Save project' }));
    await waitFor(() => downloads.length === 1, 'the project download');
    const blob = downloads[0]!.blob;
    assert.ok(blob, downloads[0]!.href);
    const saved = JSON.parse(await blob.text()) as {
      positions: Array<{ fen: string }>;
    };
    assert.match(downloads[0]!.name, /\.json$/);
    assert.deepEqual(
      saved.positions.map((position) => position.fen),
      [LOYD, START]
    );
  });
});

describe('LaTeX Studio adding and bulk editing', () => {
  function dialogText() {
    return screen.getByRole('dialog').textContent.replaceAll(/\s+/g, ' ');
  }

  test('pastes positions from the clipboard into the add dialog', async () => {
    await visit('/latex');
    const box = await openAddDialog();
    clipboard.text = '   ';
    user.click(screen.getByRole('button', { name: 'Paste' }));
    await waitFor(
      () => dialogText().includes('Your clipboard is empty.'),
      'the empty notice'
    );
    clipboard.text = `${LOYD}\n${START}`;
    user.click(screen.getByRole('button', { name: 'Paste' }));
    await waitFor(
      () => dialogText().includes('Pasted from your clipboard.'),
      'the paste notice'
    );
    assert.equal(box.value, `${LOYD}\n${START}`);
    assert.equal(document.activeElement, box);
    await waitFor(
      () => screen.queryByRole('button', { name: 'Add 2 diagrams' }),
      'the positions'
    );
    clipboard.text = '';
  });

  test('loads positions from a chosen file', async () => {
    await visit('/latex');
    const box = await openAddDialog();
    user.upload(screen.getByRole('dialog').querySelector('input[type=file]')!, [
      new File([`${LOYD}\n${START}\n`], 'problems.txt', { type: 'text/plain' })
    ]);
    await waitFor(
      () => dialogText().includes('Loaded problems.txt.'),
      'the file notice'
    );
    assert.equal(String(box.value).trim(), `${LOYD}\n${START}`);
    user.click(screen.getByRole('button', { name: 'Clear' }));
    await settle();
    assert.equal(box.value, '');
  });

  test('sets one credit on every selected diagram', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Edit credits' }));
    await settle();
    user.type(screen.getByLabelText('Value'), 'Anon');
    user.click(screen.getByRole('button', { name: 'Apply to selected' }));
    await waitFor(() => !screen.queryByRole('dialog'), 'the dialog to close');
    assert.deepEqual(diagramRows(), [
      '1Anon#2(2+1)White to moveChess Monthly 1857',
      '2Anon(16+16)White to move'
    ]);
  });

  test('deletes the selected diagrams', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Delete selected' }));
    await waitFor(() => selectionCount() === '0 diagrams', 'the deletion');
    assert.deepEqual(diagramRows(), []);
    assert.equal(
      screen.queryByRole('button', { name: 'Delete selected' }),
      null
    );
  });
});

describe('LaTeX Studio diagram editor', () => {
  async function savedProject() {
    user.click(screen.getByRole('tab', { name: 'Export' }));
    await settle(100);
    user.click(screen.getByRole('button', { name: 'Save project' }));
    await waitFor(() => downloads.length === 1, 'the project download');
    return JSON.parse(await downloads[0]!.blob!.text()) as {
      positions: StudioPosition[];
    };
  }

  async function annotatedStudio() {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('tab', { name: 'Document' }));
    await settle();
    user.click(screen.getByRole('radio', { name: /^Annotated board/ }));
    await settle();
    user.click(screen.getByRole('tab', { name: /^Diagrams/ }));
    await settle();
  }

  test('marks are only offered by the annotated board style', async () => {
    await studioWithTwoDiagrams();
    assert.match(
      document.querySelector('main')!.textContent,
      /Available with the Annotated board style under Document\./
    );
    assert.equal(
      document.querySelector('input[placeholder="e2-e4 g1-f3"]'),
      null
    );
  });

  test('reports ignored squares and arrows and keeps the marks', async () => {
    await annotatedStudio();
    user.type(screen.getByLabelText('Highlighted squares'), 'e4 z9');
    user.type(screen.getByLabelText('Circled squares'), 'f7');
    user.type(screen.getByLabelText('Arrows'), 'e2-e4 e9-e1');
    user.type(screen.getByLabelText('Arrows colour'), '#00aa00');
    await settle();
    const main = document.querySelector('main')!.textContent;
    assert.match(main, /Ignored squares: z9/);
    assert.match(main, /Ignored arrows: e9-e1/);
    assert.equal(
      screen.getByLabelText('Highlighted squares').getAttribute('aria-invalid'),
      'true'
    );
    assert.equal(
      screen.getByLabelText('Circled squares').getAttribute('aria-invalid'),
      null
    );
    const first = (await savedProject()).positions[0]!;
    assert.deepEqual(
      [first.squares, first.rings, first.arrows, first.arrowColor],
      ['e4 z9', 'f7', 'e2-e4 e9-e1', '#00aa00']
    );
  });

  test('copies the credits of one diagram to every diagram', async () => {
    await studioWithTwoDiagrams();
    const share = screen.getByRole('button', { name: 'Use for all diagrams' });
    user.click(share);
    await settle();
    assert.equal(share.textContent, 'Copied to every diagram');
    assert.deepEqual(
      (await savedProject()).positions.map(({ author, source }) => [
        author,
        source
      ]),
      [
        ['Sam Loyd', 'Chess Monthly 1857'],
        ['Sam Loyd', 'Chess Monthly 1857']
      ]
    );
  });
});
