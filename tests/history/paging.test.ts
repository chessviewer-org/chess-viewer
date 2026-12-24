import assert from 'node:assert/strict';
import { setMaxListeners } from 'node:events';
import { afterEach, before, beforeEach, describe, test } from 'node:test';

import {
  resetBrowser,
  settle,
  visit,
  waitFor
} from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal } from '@tests/support/globals';

beforeEach(resetBrowser);
afterEach(() => {
  cleanup();
  restoreStubs();
});

describe('long history', () => {
  before(() => setMaxListeners(0, window));
  test('draws 24 cards and the next ones when the end comes into view', async () => {
    const watchers = new Set<(entries: object[]) => void>();
    stubGlobal(
      'IntersectionObserver',
      class {
        constructor(readonly callback: (entries: object[]) => void) {}
        observe() {
          watchers.add(this.callback);
        }
        disconnect() {
          watchers.delete(this.callback);
        }
      }
    );
    await visit('/fen-history');
    const kings = Array.from({ length: 30 }, (_, index) => ({
      id: index + 1,
      fen: `k7/8/${'PNBRQ'[index % 5]}7/8/8/8/${index % 6 || ''}Q${7 - (index % 6) || ''}/4K3 w - - 0 1`,
      title: `Study ${index + 1}`,
      createdAt: Date.now() - index * 1000
    }));
    user.upload(document.querySelector('input[type=file]')!, [
      new File([JSON.stringify(kings)], 'h.json', { type: 'application/json' })
    ]);
    const cards = () =>
      screen
        .getAllByRole('heading')
        .filter((heading) => heading.textContent.startsWith('Study')).length;
    await waitFor(() => cards() > 0, 'the cards');
    assert.equal(cards(), 24);
    const reach = async (isIntersecting: boolean) => {
      for (const watcher of [...watchers]) watcher([{ isIntersecting }]);
      await settle();
    };
    await waitFor(() => watchers.size === 1, 'the watcher to start');
    await reach(false);
    assert.equal(cards(), 24);
    await reach(true);
    assert.equal(cards(), 30);
    await waitFor(() => watchers.size === 0, 'the watcher to stop');
  });
});
