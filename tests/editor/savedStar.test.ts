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

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const QUEEN = '8/8/8/3Q4/8/8/8/K6k w - - 0 1';
const star = (name: string) => screen.queryByRole('button', { name });

async function favorites() {
  await visit('/fen-history');
  user.click(
    await waitFor(
      () =>
        [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find(
          (tab) => tab.textContent.includes('Favorites')
        ),
      'the favorites tab'
    )
  );
  await settle();
  return document.querySelectorAll('[aria-label="Remove from favorites"]')
    .length;
}

describe('a position saved with the star', () => {
  test('is a favorite in the history until the star is taken back', async () => {
    await visit('/');
    user.click(
      await waitFor(() => star('Save to favorites'), 'the star of the editor')
    );
    await waitFor(() => star('Saved, remove from favorites'), 'the saved star');
    await settle(600);
    cleanup();
    assert.equal(await favorites(), 1);
    cleanup();
    await visit('/');
    user.click(
      await waitFor(() => star('Saved, remove from favorites'), 'the kept star')
    );
    await settle(600);
    cleanup();
    assert.equal(await favorites(), 0);
  });

  test('from the batch list is the same favorite', async () => {
    localStorage.setItem(
      'fenBatchList',
      JSON.stringify(['not a position', ` ${KINGS} `, QUEEN])
    );
    const stars = async () => {
      await visit('/advanced-fen');
      return waitFor(() => {
        const found = [
          ...document.querySelectorAll<HTMLElement>(
            '[aria-label="Toggle favorite"]'
          )
        ];
        return found.length === 2 && found;
      }, 'the stars of the list');
    };
    const pressed = (list: HTMLElement[]) =>
      list.map((item) => item.getAttribute('aria-pressed'));
    const list = await stars();
    for (const item of list) user.click(item);
    assert.deepEqual(pressed(list), ['true', 'true']);
    user.click(list[1]!);
    assert.deepEqual(pressed(list), ['true', 'false']);
    await settle(600);
    cleanup();
    assert.equal(await favorites(), 1);
    cleanup();
    assert.deepEqual(pressed(await stars()), ['true', 'false']);
  });
});
