import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement as h, Suspense } from 'react';

import {
  lazyPanel,
  restorePanels,
  shownPanels
} from '@/lib/platform/lazyPanel';

import { settle } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import { render, screen } from '@tests/support/domEnvironment';

const panel = (text: string) => () => h('p', { role: 'note' }, text);

const show = (Component: React.ComponentType<object>) =>
  render(
    h(
      Suspense,
      { fallback: h('p', { role: 'status' }, 'Loading') },
      h(Component)
    )
  );

describe('panels loaded on demand', () => {
  test('a restored panel is drawn at once with its saved state', async () => {
    const calls: string[] = [];
    const { Component } = lazyPanel(
      'restored',
      async () => {
        calls.push('code');
        return panel('Ready');
      },
      async () => {
        calls.push('state');
      }
    );
    await restorePanels(['', 'unknown', 'restored']);
    assert.deepEqual(calls.sort(), ['code', 'state']);
    const { unmount } = show(Component);
    assert.equal(screen.getByRole('note').textContent, 'Ready');
    assert.equal(screen.queryByRole('status'), null);
    assert.deepEqual(shownPanels(), ['restored']);
    unmount();
    assert.deepEqual(shownPanels(), []);
  });

  test('an opened panel waits only for its code', async () => {
    let states = 0;
    const { Component } = lazyPanel(
      'opened',
      async () => panel('Opened'),
      async () => {
        states++;
      }
    );
    const { unmount } = show(Component);
    assert.equal(screen.getByRole('status').textContent, 'Loading');
    await actAsync(() => settle());
    assert.equal(screen.getByRole('note').textContent, 'Opened');
    assert.equal(states, 0);
    unmount();
  });

  test('a panel inside another one is restored after its parent', async () => {
    const order: string[] = [];
    lazyPanel('outer', async () => {
      order.push('outer');
      lazyPanel('inner', async () => {
        order.push('inner');
        return panel('Inner');
      });
      return panel('Outer');
    });
    await restorePanels(['inner', 'outer']);
    assert.deepEqual(order, ['outer', 'inner']);
  });

  test('a panel that cannot be restored is reported', async () => {
    const failure = new Error('Chunk unavailable');
    lazyPanel('broken', () => Promise.reject(failure));
    await assert.rejects(restorePanels(['broken']), failure);
  });
});
