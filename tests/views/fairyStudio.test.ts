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

const problem = (king: string) =>
  `BeginProblem\nPieces White ${king} Black Ke8\nEndProblem`;
const tabs = () =>
  ['Diagram', 'Problem'].map((name) =>
    screen.getByRole('tab', { name }).getAttribute('aria-selected')
  );
const field = () =>
  document.querySelector('textarea') as unknown as { value: string };
const upload = (text: string) =>
  user.upload(document.querySelector('input[type=file]')!, [
    new File([text], 'set.inp', { type: 'text/plain' })
  ]);

describe('the fairy studio', () => {
  test('opens the remembered tab and ignores one it does not have', async () => {
    localStorage.setItem('fairy-studio-tab', '"problem"');
    await visit('/fairy-chess');
    assert.deepEqual(tabs(), ['false', 'true']);
    cleanup();
    localStorage.setItem('fairy-studio-tab', '"nothing"');
    await visit('/fairy-chess');
    assert.deepEqual(tabs(), ['true', 'false']);
  });

  test('shows an imported problem on the board and drops the old collection', async () => {
    await visit('/fairy-chess');
    user.click(screen.getByRole('tab', { name: 'Problem' }));
    await settle();
    assert.deepEqual(tabs(), ['false', 'true']);
    upload(
      'BeginProblem\nPieces White Ka1 Black Ke8\nNextProblem\nPieces White Kb1 Black Ke8\nEndProblem'
    );
    await waitFor(
      () => document.body.textContent.includes('set.inp'),
      'the collection'
    );
    assert.deepEqual(tabs(), ['true', 'false']);
    upload(problem('Kc1'));
    await waitFor(
      () => !document.body.textContent.includes('set.inp'),
      'the collection to close'
    );
    await waitFor(() => field().value.includes('Kc1'), 'the new problem');
    assert.match(field().value, /Pieces White Kc1 Black Ke8/);
  });
});
