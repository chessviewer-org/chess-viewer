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
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';

const POSITIONS = '["8/8/8/8/8/8/8/K6k w - - 0 1"]';
const THEMES = '[{"name":"Mine"}]';

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
  localStorage.setItem('fenBatchList', POSITIONS);
  localStorage.setItem('custom-theme-presets', THEMES);
});
afterEach(cleanup);

function mainText() {
  return document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');
}

async function openData() {
  await visit('/settings');
  user.click(screen.getByRole('tab', { name: 'Data Management' }));
  await settle(50);
}

function dialog() {
  return screen.getByRole('dialog');
}

function dialogButton(name: string) {
  const button = [...dialog().querySelectorAll('button')].find(
    (candidate) => candidate.textContent === name
  );
  assert.ok(button, name);
  return button;
}

function usage(label: string) {
  return new RegExp(`${label}(\\d+ B)Clear`).exec(mainText())?.[1];
}

describe('Settings data management', () => {
  test('shows how much each category stores in this browser', async () => {
    await openData();
    assert.equal(usage('History & favorites'), '43 B');
    assert.equal(usage('Custom themes'), '37 B');
    assert.equal('fenBatchList'.length + POSITIONS.length, 43);
    assert.equal('custom-theme-presets'.length + THEMES.length, 37);
  });

  test('exports the saved values as a JSON backup', async () => {
    await openData();
    user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => downloads.length === 1, 'the backup download');
    assert.equal(downloads[0]!.name, 'chessviewer-data.json');
    const backup = JSON.parse(await downloads[0]!.blob!.text()) as Record<
      string,
      string
    >;
    assert.equal(backup['fenBatchList'], POSITIONS);
    assert.equal(backup['custom-theme-presets'], THEMES);
    assert.match(mainText(), /Data exported/);
  });

  test('imports a backup into local storage', async () => {
    await openData();
    user.upload(document.querySelector('main input[type=file]')!, [
      new File(
        [
          JSON.stringify({
            fenBatchList: '["imported"]',
            unknown: 'ignored'
          })
        ],
        'b.json',
        {
          type: 'application/json'
        }
      )
    ]);
    await waitFor(
      () =>
        mainText().includes(
          'Data imported. Refresh the page to see all changes.'
        ),
      'the import message'
    );
    assert.equal(localStorage.getItem('fenBatchList'), '["imported"]');
    assert.equal(localStorage.getItem('unknown'), null);
  });

  test('rejects a file that is not a backup object', async () => {
    await openData();
    user.upload(document.querySelector('main input[type=file]')!, [
      new File(['[1, 2, 3]'], 'b.json', { type: 'application/json' })
    ]);
    await waitFor(() => screen.queryByRole('dialog'), 'the alert');
    assert.match(
      dialog().textContent,
      /Import FailedInvalid backup file format\./
    );
    assert.equal(localStorage.getItem('fenBatchList'), POSITIONS);
  });

  test('clearing history waits for confirmation', async () => {
    localStorage.setItem('fen-history-skip-delete-confirm', 'true');
    await openData();
    user.click(screen.getByRole('button', { name: 'Clear History' }));
    await settle();
    assert.match(dialog().textContent, /^Clear FEN History/);
    user.click(dialogButton('Cancel'));
    await settle();
    assert.notEqual(localStorage.getItem('fenBatchList'), null);
    user.click(screen.getByRole('button', { name: 'Clear History' }));
    await settle();
    user.click(dialogButton('Confirm'));
    await waitFor(
      () => mainText().includes('FEN history cleared.'),
      'the cleared message'
    );
    assert.equal(localStorage.getItem('fen-history-skip-delete-confirm'), null);
    assert.equal(usage('History & favorites'), '43 B');
    assert.notEqual(localStorage.getItem('custom-theme-presets'), null);
  });

  test('clears a single storage category', async () => {
    await openData();
    const clears = screen.getAllByRole('button', { name: 'Clear' });
    user.click(clears[2]!);
    await settle();
    assert.match(dialog().textContent, /^Clear Custom themes/);
    user.click(dialogButton('Confirm'));
    await waitFor(
      () =>
        mainText().includes(
          'Custom themes cleared. Refresh the page to see changes.'
        ),
      'the cleared message'
    );
    assert.equal(localStorage.getItem('custom-theme-presets'), null);
    assert.notEqual(localStorage.getItem('fenBatchList'), null);
  });

  test('reset removes every saved value', async () => {
    await openData();
    user.click(screen.getByRole('button', { name: 'Reset' }));
    await settle();
    user.click(dialogButton('Confirm'));
    await waitFor(
      () => mainText().includes('Data reset. Refresh the page to start clean.'),
      'the reset'
    );
    assert.equal(localStorage.getItem('fenBatchList'), null);
    assert.equal(localStorage.getItem('custom-theme-presets'), null);
  });
});
