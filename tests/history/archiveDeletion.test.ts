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

const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent);
const press = (name: RegExp | string) =>
  user.click(screen.getByRole('button', { name }));

async function history(...entries: Array<Record<string, unknown>>) {
  await visit('/fen-history');
  user.click(screen.getByRole('button', { name: 'Import' }));
  user.upload(document.querySelector('input[type=file]')!, [
    new File(
      [
        JSON.stringify(
          entries.map((entry, index) => ({
            id: index + 1,
            createdAt: Date.now() - 1000 * (index + 1),
            ...entry
          }))
        )
      ],
      'history.json',
      { type: 'application/json' }
    )
  ]);
  await waitFor(
    () => tabs()[0] === `Active (${entries.length})`,
    'the imported positions'
  );
}

const FIRST = { fen: '8/8/8/8/8/8/4k3/4K2R w K - 0 1', title: 'One' };
const SECOND = { fen: '8/8/8/8/8/8/8/K6k w - - 0 1', title: 'Two' };

const card = (title: string) =>
  screen.getByRole('heading', { name: title }).closest('.card')!;
const cardButton = (title: string, name: string) =>
  user.click(card(title).querySelector(`[aria-label="${name}"]`)!);
const question = () =>
  screen
    .queryByRole('dialog')
    ?.textContent.match(/permanently delete .*? undone\./i)?.[0] ?? null;

async function archive(...titles: string[]) {
  for (const title of titles) {
    cardButton(title, 'Archive');
    await waitFor(
      () => screen.queryByRole('heading', { name: title }) === null,
      `${title} to leave`
    );
  }
  user.click(screen.getByRole('tab', { name: /^Archive/ }));
  await settle(50);
}

describe('deleting from the archive', () => {
  test('asks about one position, and closing the question keeps it', async () => {
    await history(FIRST, SECOND);
    await archive('One');
    assert.equal(question(), null);
    press('Delete');
    await settle();
    assert.equal(
      question(),
      'permanently delete this position? This action cannot be undone.'
    );
    press('Cancel');
    await settle(50);
    assert.equal(question(), null);
    assert.deepEqual(tabs(), ['Active (1)', 'Favorites (0)', 'Archive (1)']);
  });

  test('counts the positions when several are selected', async () => {
    await history(FIRST, SECOND);
    await archive('One', 'Two');
    press('Select all');
    await settle();
    user.click(screen.getAllByRole('button', { name: 'Delete' })[0]!);
    await settle();
    assert.equal(
      question(),
      'Permanently delete the selected positions (2)? This action cannot be undone.'
    );
  });
});

describe('the favourite action of a selection', () => {
  test('takes the star away only when every selected position has one', async () => {
    await history(FIRST, SECOND);
    cardButton('One', 'Add to favorites');
    await waitFor(() => tabs()[1] === 'Favorites (1)', 'the first star');
    press('Select all');
    await settle();
    press('Favorite');
    await waitFor(() => tabs()[1] === 'Favorites (2)', 'both stars');
    if (screen.queryByRole('button', { name: 'Select all' })) {
      press('Select all');
      await settle();
    }
    press('Unfavorite');
    await waitFor(() => tabs()[1] === 'Favorites (0)', 'no stars');
    assert.deepEqual(tabs(), ['Active (2)', 'Favorites (0)', 'Archive (0)']);
  });
});
