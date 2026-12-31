import { afterEach, beforeEach } from 'node:test';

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

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
});

afterEach(cleanup);

export const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function diagramRows() {
  return screen
    .getAllByRole('button')
    .filter((button) =>
      /^\d+\D.*(White|Black) to move/.test(button.textContent)
    )
    .map((button) => button.textContent);
}

export function diagramCount() {
  return document.querySelector('.navigator .count')?.textContent;
}

export async function openAddDialog() {
  user.click(screen.getAllByRole('button', { name: 'Add diagram' })[0]!);
  await settle();
  return screen.getByRole('textbox', {
    name: /FEN, Fairy FEN or Popeye problem/
  });
}

async function addDiagrams(text: string, count: number) {
  user.type(await openAddDialog(), text);
  const add = await waitFor(
    () =>
      screen.queryByRole('button', {
        name: `Add ${count} diagrams`
      }),
    'the recognised positions'
  );
  await waitFor(() => !add.disabled, 'an enabled add button');
  user.click(add);
  await waitFor(() => !screen.queryByRole('dialog'), 'the dialog to close');
}

export async function studioWithTwoDiagrams() {
  await visit('/latex');
  await addDiagrams(
    `${LOYD} | Sam Loyd | Chess Monthly 1857 | #2\n${START}`,
    2
  );
}
