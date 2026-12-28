import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { logger } from '@/lib/platform/logger';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const FENS = ['a', 'b', 'c', 'd'].map(
  (_, index) =>
    `8/8/8/8/8/8/4k3/${'Q'.repeat(index + 1)}2K${4 - index} w - - 0 1`
);

const slot = (number: number) =>
  screen.getByRole('textbox', { name: `Position ${number}` });
const mainText = () =>
  document.querySelector('main')!.textContent.replaceAll(/\s+/g, ' ');

async function open(count: number) {
  await visit('/advanced-fen');
  for (let index = 0; index < count; index++) {
    user.type(slot(index + 1), FENS[index]!);
    await settle();
  }
  await waitFor(() => mainText().includes(`${count} valid`), 'the positions');
}

async function tab(name: string) {
  user.click(screen.getByRole('tab', { name }));
  await settle(50);
}

async function shownAfter(selected: number, removed: number) {
  await tab('Board Style & Preview');
  for (let step = 1; step < selected; step++) {
    user.click(screen.getByRole('button', { name: 'Next' }));
    await settle();
  }
  await tab('Positions');
  user.click(
    screen.getByRole('button', { name: `Remove position ${removed}` })
  );
  await settle();
  await tab('Board Style & Preview');
  return /(\d) \/ (\d)/.exec(mainText())?.slice(1).map(Number);
}

describe('the previewed position', () => {
  for (const [selected, removed, expected] of [
    [2, 1, 1],
    [2, 3, 2],
    [2, 2, 2],
    [3, 3, 2],
    [3, 1, 2]
  ] as const)
    test(`${selected} of 3 becomes ${expected} when ${removed} is removed`, async () => {
      await open(3);
      assert.deepEqual(await shownAfter(selected, removed), [expected, 2]);
    });

  test('falls back to the last valid one when its text breaks', async () => {
    await open(3);
    await tab('Board Style & Preview');
    user.click(screen.getByRole('button', { name: 'Previous' }));
    await settle();
    await tab('Positions');
    user.type(slot(3), 'junk');
    await settle();
    await tab('Board Style & Preview');
    assert.match(mainText(), /2 \/ 2/);
  });

  test('starts from the first one after everything is cleared', async () => {
    await open(3);
    await tab('Board Style & Preview');
    user.click(screen.getByRole('button', { name: 'Previous' }));
    await tab('Positions');
    user.click(screen.getByRole('button', { name: 'Clear all' }));
    await settle();
    user.click(screen.getByRole('button', { name: 'Confirm clear' }));
    await settle();
    for (const index of [0, 1, 2]) {
      user.type(slot(index + 1), FENS[index]!);
      await settle();
    }
    await tab('Board Style & Preview');
    assert.match(mainText(), /1 \/ 3/);
  });

  test('is not moved by removing an invalid slot', async () => {
    await open(3);
    user.type(slot(4), 'junk');
    await settle();
    assert.deepEqual(await shownAfter(3, 4), [3, 3]);
  });
});

describe('importing positions from a file', () => {
  const choose = async (file: File) => {
    user.upload(screen.getByLabelText('Popeye, Olive or FEN file'), [file]);
    await settle(50);
  };
  const file = (text: string) => new File([text], 'mine.txt');

  test('adds the new ones and tells how many were left out', async () => {
    await open(1);
    await choose(file([FENS[0], FENS[1], 'junk'].join('\n')));
    assert.equal(slot(2).value, FENS[1]);
    assert.match(
      document.body.textContent,
      /Added 1 from mine\.txt; skipped 2\./
    );
    await choose(file(FENS[2]!));
    assert.equal(slot(3).value, FENS[2]);
    assert.doesNotMatch(document.body.textContent, /skipped 0/);
    await choose(file(FENS[2]!));
    assert.match(
      document.body.textContent,
      /mine\.txt has no new valid positions\./
    );
  });

  test('takes a file of exactly 1 MB and refuses a larger one', async () => {
    await open(0);
    const padded = (size: number) =>
      file(FENS[0]! + '\n'.repeat(size - FENS[0]!.length));
    await choose(padded(1024 * 1024 + 1));
    assert.match(
      document.body.textContent,
      /Choose a Popeye, Olive or FEN file up to 1 MB\./
    );
    assert.equal(slot(1).value, '');
    await choose(padded(1024 * 1024));
    assert.equal(slot(1).value, FENS[0]);
  });

  test('says when the browser cannot read it', async (t) => {
    const log = t.mock.method(logger, 'error', () => {});
    await open(1);
    const broken = file('x');
    Object.assign(broken, {
      text: () => Promise.reject(new Error('moved'))
    });
    await choose(broken);
    assert.match(document.body.textContent, /Could not read mine\.txt\./);
    assert.equal(log.mock.callCount(), 1);
  });
});

describe('the tab named in the address', () => {
  for (const [name, title] of [
    ['positions', 'Positions'],
    ['preview-style', 'Board Style & Preview'],
    ['export-settings', 'Export Settings'],
    ['junk', 'Positions'],
    ['', 'Positions']
  ] as const)
    test(`"${name}" opens ${title}`, async () => {
      await visit(`/advanced-fen?tab=${name}`);
      const selected = screen
        .getAllByRole('tab')
        .filter((item) => item.getAttribute('aria-selected') === 'true')
        .map((item) => item.textContent);
      assert.deepEqual(selected, [title]);
    });
});
