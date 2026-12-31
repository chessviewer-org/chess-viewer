import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { PageActionMenu } from '@/ui/PageHeader/PageActionMenu';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

const trigger = () => screen.getByRole('button', { name: 'Save' });
const expanded = () => trigger().getAttribute('aria-expanded');
const focused = () => document.activeElement?.textContent;
const key = async (name: string) => {
  user.keyDown(document.activeElement!, name);
  await settle();
};

describe('the Save menu', () => {
  test('is worked with the keyboard and returns focus', async () => {
    await visit('/fairy-chess');
    trigger().focus();
    await key('ArrowDown');
    assert.equal(expanded(), 'true');
    assert.equal(focused(), 'Popeye .inp');
    await key('ArrowDown');
    assert.equal(focused(), 'Olive .olv');
    await key('Escape');
    assert.equal(expanded(), 'false');
    assert.equal(document.activeElement, trigger());
    await key('ArrowUp');
    assert.equal(focused(), 'Olive .olv');
  });

  test('skips an item that is off and names one without an extension plainly', async () => {
    const chosen: string[] = [];
    const item = (id: string, disabled = false) => ({
      id,
      label: `${id} project`,
      disabled,
      onSelect: () => chosen.push(id)
    });
    render(
      h(PageActionMenu, {
        icon: 'I',
        label: 'Save',
        hint: 'Projects',
        items: [item('New', true), item('Open'), item('Keep')]
      })
    );
    user.click(trigger());
    await settle();
    assert.deepEqual(
      screen
        .getAllByRole('menuitem')
        .map((entry) => [entry.textContent, entry.getAttribute('aria-label')]),
      [
        ['New project', 'New project'],
        ['Open project', 'Open project'],
        ['Keep project', 'Keep project']
      ]
    );
    assert.equal(focused(), 'Open project');
    await key('ArrowUp');
    assert.equal(focused(), 'Keep project');
    user.click(document.activeElement!);
    await settle();
    assert.deepEqual(chosen, ['Keep']);
    assert.equal(expanded(), 'false');
  });
});
