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
  downloads,
  screen,
  user
} from '@tests/support/domEnvironment';

beforeEach(async () => {
  await resetBrowser();
  downloads.splice(0);
});
afterEach(cleanup);

const LOYD = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';

describe('batch export', () => {
  test('a cancelled export says so and saves nothing', async () => {
    await visit('/advanced-fen');
    user.type(screen.getByRole('textbox', { name: 'Position 1' }), LOYD);
    await settle(100);
    user.click(screen.getByRole('tab', { name: 'Export Settings' }));
    await settle(50);
    user.click(screen.getByRole('button', { name: 'Download Active (1)' }));
    const cancel = await waitFor(
      () => screen.queryByRole('button', { name: /^Cancel/ }),
      'the cancel button'
    );
    user.click(cancel);
    await waitFor(() => screen.queryByText('Export cancelled'), 'the notice');
    assert.deepEqual(downloads, []);
  });
});
