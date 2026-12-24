import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { STORAGE_FULL_EVENT } from '@/lib/platform/storageHealth';
import { StorageWarning } from '@/ui/StorageWarning';

import { settle } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

async function mount(usage: number, quota: number) {
  stubProperty(navigator, 'storage', {
    estimate: () => Promise.resolve({ usage, quota })
  });
  render(h(StorageWarning, null));
  await settle();
}

const state = () =>
  screen.queryByRole('alert')?.getAttribute('data-state') ?? null;

const fill = () => window.dispatchEvent(new Event(STORAGE_FULL_EVENT));

describe('storage warning', () => {
  afterEach(() => {
    cleanup();
    restoreStubs();
  });

  test('appears from ninety percent of the quota', async () => {
    await mount(89, 100);
    assert.equal(state(), null);
    cleanup();
    await mount(90, 100);
    assert.equal(state(), 'nearly-full');
    assert.equal(
      screen.getByRole('link', { name: 'Manage data' }).getAttribute('href'),
      '/settings?tab=data'
    );
  });

  test('a failed write is more serious and can be dismissed', async () => {
    await mount(0, 0);
    assert.equal(state(), null);
    fill();
    await settle();
    assert.equal(state(), 'full');
    assert.match(
      screen.getByRole('alert').textContent,
      /^Browser storage is full\. Recent changes could not be saved/
    );
    user.click(screen.getByRole('button', { name: 'Dismiss storage warning' }));
    assert.equal(state(), null);
    fill();
    await settle();
    assert.equal(state(), 'full');
  });

  test('a late estimate does not soften a full warning', async () => {
    let reply: (estimate: { usage: number; quota: number }) => void = () => {};
    stubProperty(navigator, 'storage', {
      estimate: () =>
        new Promise((resolve) => {
          reply = resolve;
        })
    });
    render(h(StorageWarning, null));
    fill();
    reply({ usage: 95, quota: 100 });
    await settle();
    assert.equal(state(), 'full');
  });
});
