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
  screen,
  user
} from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const PROBLEM =
  'BeginProblem\nStipulation h#2\nCondition Circe\nPieces White Kf6 Qg6 Black Kh8\nEndProblem';

const slot = (number: number) =>
  screen.getByRole('textbox', { name: `Position ${number}` });
const card = (number: number) => slot(number).closest('.card')!;

describe('batch position cards', () => {
  test('Enter breaks the line only inside a Popeye problem', async () => {
    await visit('/advanced-fen');
    user.type(slot(1), LOYD);
    user.type(slot(2), PROBLEM);
    await settle(50);
    assert.equal(user.keyDown(slot(1), 'Enter'), false);
    assert.equal(user.keyDown(slot(1), 'a'), true);
    assert.equal(user.keyDown(slot(2), 'Enter'), true);
  });

  test('a problem lists its stipulation, condition and pieces', async () => {
    await visit('/advanced-fen');
    user.type(slot(1), PROBLEM);
    await settle(50);
    const facts = screen
      .getByRole('list', { name: 'Popeye problem summary' })
      .querySelectorAll('li')
      .map((item) => item.textContent);
    assert.deepEqual(facts.slice(0, 3), ['h#2', 'Circe', '3 pieces']);
  });

  test('a repeated position is refused and explained', async () => {
    await visit('/advanced-fen');
    user.type(slot(1), LOYD);
    user.type(slot(2), LOYD);
    await waitFor(
      () => /already in another slot/.test(card(2).textContent),
      'the warning'
    );
    assert.equal(slot(2).getAttribute('aria-invalid'), 'true');
    assert.equal(slot(1).getAttribute('aria-invalid'), null);
  });

  test('pastes into, favours and removes a slot', async () => {
    await visit('/advanced-fen');
    clipboard.text = LOYD;
    user.click(screen.getByRole('button', { name: 'Paste into position 1' }));
    await waitFor(() => slot(1).value === LOYD, 'the pasted position');
    const favorite = () =>
      screen.getByRole('button', { name: 'Toggle favorite' });
    assert.equal(favorite().getAttribute('aria-pressed'), 'false');
    user.click(favorite());
    await settle();
    assert.equal(favorite().getAttribute('aria-pressed'), 'true');
    user.click(screen.getByRole('button', { name: 'Remove position 1' }));
    await waitFor(() => slot(1).value === '', 'the emptied slot');
  });
});
