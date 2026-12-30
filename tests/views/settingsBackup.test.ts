import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { loadCards, writeCards } from '@/modules/history/store/historyDb';

import {
  database,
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
import { captureConsole } from '@tests/support/globals';

const HISTORY = 'chessviewer-history:guest';
const card: ActiveHistoryEntry = {
  id: 1,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: 10,
  lastActiveAt: 20,
  source: 'manual',
  isFavorite: false
};

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
  await writeCards([card]);
});
afterEach(() => {
  database.failWrites(HISTORY, null);
  database.failReads(HISTORY, null);
  cleanup();
});

const main = () => document.querySelector('main')!;
const text = () => main().textContent.replaceAll(/\s+/g, ' ');
const usage = (label: string) =>
  new RegExp(`${label}([\\d.]+ K?B)`).exec(text())?.[1];
const alertText = async () =>
  (await waitFor(() => screen.queryByRole('dialog'), 'the alert')).textContent;

async function openData() {
  await visit('/settings');
  user.click(screen.getByRole('tab', { name: 'Data Management' }));
  await waitFor(
    () => (usage('History & favorites') ?? '0 B') !== '0 B',
    'the sizes'
  );
}

async function confirm(name: string, index = 0) {
  user.click(screen.getAllByRole('button', { name })[index]!);
  const button = await waitFor(
    () =>
      [
        ...(screen.queryByRole('dialog')?.querySelectorAll('button') ?? [])
      ].find((candidate) => candidate.textContent === 'Confirm'),
    'the question'
  );
  user.click(button);
  await settle(50);
}

const fileInput = () =>
  main().querySelector<HTMLInputElement>('input[type=file]')!;
const choose = (data: unknown) =>
  user.upload(fileInput(), [new File([JSON.stringify(data)], 'b.json')]);

describe('the history in the settings', () => {
  test('counts, is exported and disappears when it is cleared', async () => {
    await openData();
    const size = `${JSON.stringify([card]).length} B`;
    assert.equal(usage('History & favorites'), size);
    user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => downloads.length === 1, 'the backup');
    const backup = await downloads[0]!.blob!.text();
    assert.deepEqual(
      JSON.parse(
        (JSON.parse(backup) as Record<string, string>)['fen-history']!
      ),
      [card]
    );
    assert.equal(backup.startsWith('{\n  "fen-history"'), true);
    await confirm('Clear History');
    assert.equal(usage('History & favorites'), '0 B');
    assert.deepEqual(await loadCards(), []);
  });

  test('comes back from a backup next to what is saved', async () => {
    await openData();
    const before = usage('History & favorites');
    choose({
      'fen-history': JSON.stringify([
        { ...card, id: 2, fen: '8/8/8/8/8/8/8/1K5k w - - 0 1' }
      ])
    });
    await waitFor(() => text().includes('Data imported.'), 'the import');
    await waitFor(() => usage('History & favorites') !== before, 'the size');
    assert.equal((await loadCards()).length, 2);
  });

  test('that cannot be deleted stops the clearing and says so', async (t) => {
    const errors = captureConsole(t, 'error');
    localStorage.setItem('advancedFENFavorites', '[]');
    await openData();
    database.failWrites(HISTORY, new DOMException('', 'UnknownError'));
    for (const [name, index] of [
      ['Clear', 1],
      ['Clear History', 0],
      ['Reset', 0]
    ] as const) {
      await confirm(name, index);
      assert.match(
        await alertText(),
        /Clear FailedSaved history could not be deleted\. Nothing else was removed\./
      );
      user.click(screen.getByRole('button', { name: 'Close dialog' }));
      await waitFor(() => !screen.queryByRole('dialog'), 'the closed alert');
    }
    assert.equal(localStorage.getItem('advancedFENFavorites'), '[]');
    assert.doesNotMatch(text(), /cleared|Data reset/);
    assert.equal(errors().length, 3);
  });

  test('that cannot be read is not exported', async () => {
    await openData();
    database.failReads(HISTORY, new DOMException('', 'UnknownError'));
    user.click(screen.getByRole('button', { name: 'Export' }));
    assert.match(
      await alertText(),
      /Export Failed.*No backup was downloaded\./
    );
    assert.equal(downloads.length, 0);
  });
});

describe('preferences in the settings', () => {
  const PREFERENCES = {
    cv_contrast: 'high',
    cv_square_pattern: 'hatched',
    'enforce-rules-fairy': 'true',
    'fairy-palette-rotation': '90'
  };

  test('are exported, removed by a reset and restored', async () => {
    for (const [key, value] of Object.entries(PREFERENCES))
      localStorage.setItem(key, value);
    localStorage.setItem('cv_latex_project', '{}');
    await openData();
    user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => downloads.length === 1, 'the backup');
    const backup = JSON.parse(await downloads[0]!.blob!.text()) as Record<
      string,
      string
    >;
    const stored = () =>
      Object.keys(PREFERENCES).map((key) => localStorage.getItem(key));
    assert.deepEqual(
      Object.keys(PREFERENCES).map((key) => backup[key]),
      Object.values(PREFERENCES)
    );
    await confirm('Reset');
    assert.deepEqual(stored(), [null, null, null, null]);
    assert.equal(localStorage.getItem('cv_latex_project'), '{}');
    choose(backup);
    await waitFor(() => text().includes('Data imported.'), 'the import');
    assert.deepEqual(stored(), Object.values(PREFERENCES));
  });

  test('a backup without room for them is reported', async (t) => {
    await openData();
    t.mock.method(localStorage, 'setItem', () => {
      throw new DOMException('', 'QuotaExceededError');
    });
    choose({ cv_contrast: 'high' });
    assert.match(await alertText(), /no room for the settings/);
    assert.doesNotMatch(text(), /Data imported/);
  });
});

test('the same backup file can be chosen again after a failure', async () => {
  await openData();
  const input = fileInput();
  input.value = 'C:\\fakepath\\b.json';
  choose([1]);
  assert.match(await alertText(), /Invalid backup file format/);
  assert.equal(input.value, '');
});
