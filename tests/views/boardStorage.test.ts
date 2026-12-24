import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  mirrorWorkspaceValue,
  readWorkspaceValue,
  WORKSPACE_DATABASE
} from '@/lib/platform/workspaceStore';
import {
  evaluationBytes,
  EvaluationStore
} from '@/modules/analysis/session/evaluationStore';

import {
  database,
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { captureConsole } from '@tests/support/globals';

const state = { status: 'done' } as never;

beforeEach(async () => {
  await resetBrowser();
  localStorage.setItem('chess-print-caption', 'one');
  new EvaluationStore(
    'stockfish',
    () => null,
    () => true
  ).record('k', state);
  mirrorWorkspaceValue('fairy-position', 'saved');
  await waitFor(async () => (await evaluationBytes()) > 0, 'the evaluation');
  await settle();
});
afterEach(cleanup);

const main = () => document.querySelector('main')!;
const text = () => main().textContent.replaceAll(/\s+/g, ' ');
const usage = (label: string) =>
  new RegExp(`${label}([\\d.]+ K?B)`).exec(text())?.[1];

async function openData() {
  await visit('/settings');
  user.click(screen.getByRole('tab', { name: 'Data Management' }));
  await settle(50);
}

async function clearRow(index: number) {
  user.click(screen.getAllByRole('button', { name: 'Clear' })[index]!);
  await settle();
  user.click(screen.getByRole('button', { name: 'Confirm' }));
  await settle(50);
}

describe('board data in the settings', () => {
  test('counts and clears saved evaluations with the rest', async () => {
    await openData();
    const own = 'chess-print-captionone'.length;
    assert.equal(
      usage('Board & display'),
      `${(await evaluationBytes()) + own} B`
    );
    await clearRow(0);
    assert.equal(usage('Board & display'), '0 B');
    assert.equal(await evaluationBytes(), 0);
    assert.equal(localStorage.getItem('chess-print-caption'), null);
    assert.equal(await readWorkspaceValue('fairy-position'), null);
    assert.match(text(), /Board & display cleared\. Refresh the page/);
  });

  test('stays when something else is cleared', async () => {
    localStorage.setItem('cv_contrast', 'high');
    await openData();
    const before = usage('Board & display');
    await clearRow(3);
    assert.match(text(), /Preferences cleared\./);
    assert.equal(usage('Board & display'), before);
    assert.equal((await evaluationBytes()) > 0, true);
  });

  test('a copy that cannot be removed is written to the log', async (t) => {
    const errors = captureConsole(t, 'error');
    await openData();
    database.failWrites(WORKSPACE_DATABASE, new DOMException('', 'DataError'));
    await clearRow(0);
    database.failWrites(WORKSPACE_DATABASE, null);
    assert.equal(errors().length, 1);
    assert.match(
      String(errors()[0]),
      /Could not clear saved workspace values:/
    );
    assert.equal(usage('Board & display'), '0 B');
  });
});
