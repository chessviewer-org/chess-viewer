import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { resetBrowser, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

beforeEach(resetBrowser);
afterEach(() => {
  cleanup();
  restoreStubs();
});

describe('the pages with a sidebar', () => {
  test('about fades to another section and starts at its top', async () => {
    const scrolls: unknown[][] = [];
    let faded = 0;
    await visit('/about');
    stubProperty(
      window,
      'scrollTo',
      ((...args: unknown[]) => void scrolls.push(args)) as never
    );
    stubProperty(document, 'startViewTransition', ((update: () => void) => {
      faded++;
      update();
    }) as never);
    user.click(screen.getByRole('tab', { name: 'Privacy' }));
    assert.equal(location.search, '?tab=privacy');
    assert.deepEqual(scrolls, [[0, 0]]);
    assert.equal(faded, 1);
  });

  test('batch export keeps preview and export in a group that folds', async () => {
    await visit('/advanced-fen');
    const group = screen.getByRole('button', { name: 'Preview / Export' });
    assert.equal(group.getAttribute('aria-expanded'), 'false');
    user.click(group);
    assert.equal(group.getAttribute('aria-expanded'), 'true');
    user.click(screen.getByRole('tab', { name: 'Export Settings' }));
    assert.equal(document.querySelectorAll('.tabPanel').length, 1);
  });
});
