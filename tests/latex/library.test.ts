import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function diagramsTab() {
  return screen.getByRole('tab', { name: /^Diagrams/ }).textContent;
}

async function studioWithTwoDiagrams() {
  await visit('/latex');
  user.click(screen.getAllByRole('button', { name: 'Add diagram' })[0]!);
  await settle();
  user.type(
    screen.getByRole('textbox', { name: /FEN, Fairy FEN or Popeye problem/ }),
    `${LOYD}\n${START}`
  );
  const add = await waitFor(
    () => screen.queryByRole('button', { name: 'Add 2 diagrams' }),
    'the recognised positions'
  );
  await waitFor(() => !add.disabled, 'an enabled add button');
  user.click(add);
  await waitFor(() => diagramsTab() === 'Diagrams2', 'two diagrams');
}

function rows() {
  return [
    ...screen
      .getByRole('list', { name: 'Saved projects' })
      .querySelectorAll('li')
  ].map((row) => row.textContent.replace(/ · Edited .*?(Open)?$/, '$1'));
}

async function openLibrary() {
  user.click(screen.getByRole('button', { name: 'Saved projects' }));
  await waitFor(
    () =>
      !screen
        .getByRole('dialog', { name: 'Projects' })
        .textContent.includes('Loading projects…'),
    'the loaded list'
  );
}

describe('LaTeX project library', () => {
  test('a new project keeps the previous one in the library', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('button', { name: 'New project' }));
    await settle(100);
    assert.equal(diagramsTab(), 'Diagrams0');
    await openLibrary();
    assert.deepEqual(rows(), [
      'Untitled project0 diagramsOpen now',
      'Untitled project2 diagramsOpen'
    ]);
  });

  test('deleting a saved project can be undone before the dialog closes', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('button', { name: 'New project' }));
    await settle(100);
    await openLibrary();
    user.click(screen.getByRole('button', { name: 'Delete Untitled project' }));
    await waitFor(
      () => rows()[1] === 'Untitled projectDeleted',
      'the deleted row'
    );
    assert.equal(screen.queryByRole('button', { name: 'Open' }), null);
    user.click(
      screen.getByRole('button', { name: 'Restore Untitled project' })
    );
    await waitFor(
      () => rows()[1] === 'Untitled project2 diagramsOpen',
      'the restored row'
    );
    assert.ok(screen.getByRole('button', { name: 'Open' }));
  });

  test('opens a saved project in place of the current one', async () => {
    await studioWithTwoDiagrams();
    user.click(screen.getByRole('button', { name: 'New project' }));
    await settle(100);
    await openLibrary();
    user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => diagramsTab() === 'Diagrams2', 'the reopened project');
    assert.equal(screen.queryByRole('dialog'), null);
    await openLibrary();
    assert.deepEqual(rows(), ['Untitled project2 diagramsOpen now']);
  });
});

describe('LaTeX add from history', () => {
  async function historyThenStudio() {
    await visit('/fen-history');
    user.click(screen.getByRole('button', { name: 'Import' }));
    user.upload(document.querySelector('input[type=file]')!, [
      new File(
        [
          JSON.stringify([
            {
              id: 1,
              fen: LOYD,
              title: 'Loyd study',
              createdAt: Date.now() - 1_000
            },
            { id: 2, fen: START, createdAt: Date.now() - 2_000 }
          ])
        ],
        'history.json',
        { type: 'application/json' }
      )
    ]);
    await waitFor(
      () => screen.queryByRole('tab', { name: 'Active (2)' }),
      'the imported positions'
    );
    await settle(600);
    cleanup();
    await visit('/latex');
    user.click(screen.getAllByRole('button', { name: 'Add diagram' })[0]!);
    await settle();
    const fromHistory = screen.getByRole('button', { name: 'From history' });
    await waitFor(() => !fromHistory.disabled, 'the history positions');
    user.click(fromHistory);
    await settle();
  }

  function pickerButton(label: string) {
    const button = [
      ...screen
        .getByRole('dialog', { name: 'Add from history' })
        .querySelectorAll('button')
    ].find((candidate) => candidate.textContent === label);
    assert.ok(button, label);
    return button;
  }

  function box(index: number) {
    const input = screen
      .getByRole('list', { name: 'Positions in your history' })
      .querySelectorAll('input')[index];
    assert.ok(input, `checkbox ${index}`);
    return input;
  }

  function picks() {
    return [
      ...screen
        .getByRole('list', { name: 'Positions in your history' })
        .querySelectorAll('label')
    ].map((row) => [
      row.querySelector('.historyTitle')!.textContent,
      row.querySelector('input')!.checked
    ]);
  }

  test('lists history positions and adds the chosen ones as diagrams', async () => {
    await historyThenStudio();
    assert.deepEqual(picks(), [
      ['Loyd study', false],
      ['Untitled position', false]
    ]);
    const add = pickerButton('Add diagram');
    assert.equal(add.disabled, true);
    user.click(box(0));
    await settle();
    user.click(box(1));
    await settle();
    assert.equal(
      screen
        .getByRole('dialog', { name: 'Add from history' })
        .querySelector('[role="status"]')!.textContent,
      '2 selected'
    );
    user.click(pickerButton('Add 2 diagrams'));
    await waitFor(() => diagramsTab() === 'Diagrams2', 'the added diagrams');
    assert.equal(
      screen.getByRole('textbox', { name: 'FEN notation input' }).value,
      LOYD
    );
  });

  test('unchecking a position removes it from the selection', async () => {
    await historyThenStudio();
    user.click(box(0));
    await settle();
    assert.deepEqual(picks()[0], ['Loyd study', true]);
    user.click(box(0));
    await settle();
    assert.deepEqual(picks(), [
      ['Loyd study', false],
      ['Untitled position', false]
    ]);
    assert.equal(pickerButton('Add diagram').disabled, true);
  });
});
