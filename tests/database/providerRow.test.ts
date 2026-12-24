import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { Search } from '@/assets/icons';
import { ManualProviderRow } from '@/modules/editor/database/ManualProviderRow';
import { ProviderRow } from '@/modules/editor/database/ProviderRow';
import type { ProviderState } from '@/modules/editor/hooks/useDatabaseSearch';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

function row(status: ProviderState['status'], url: string | null = null) {
  let searches = 0;
  render(
    h(ProviderRow, {
      Icon: Search,
      state: { status, label: 'Lichess', url, search: () => void searches++ }
    })
  );
  return () => searches;
}

describe('database provider row', () => {
  test('the button names the state it shows and searches when pressed', () => {
    for (const [status, name] of [
      ['idle', 'Search Lichess'],
      ['notfound', 'No match Lichess'],
      ['error', 'Retry Lichess']
    ] as const) {
      const searches = row(status);
      const button = screen.getByRole('button', { name });
      assert.equal(button.getAttribute('data-state'), status);
      user.click(button);
      assert.equal(searches(), 1, status);
      cleanup();
    }
  });

  test('a running search cannot be started twice', () => {
    const searches = row('searching');
    const button = screen.getByRole('button', { name: 'Searching… Lichess' });
    assert.equal(button.disabled, true);
    assert.equal(button.textContent, 'Searching…');
    assert.equal(searches(), 0);
  });

  test('a found game opens safely in a new tab', () => {
    row('found', 'https://lichess.org/abc');
    const link = screen.getByRole('link', {
      name: 'Open Lichess result in a new tab'
    });
    assert.equal(link.getAttribute('href'), 'https://lichess.org/abc');
    assert.equal(link.getAttribute('target'), '_blank');
    assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(screen.queryByRole('button'), null);
  });

  test('a found state without a link falls back to searching again', () => {
    row('found');
    assert.ok(screen.getByRole('button', { name: 'Search Lichess' }));
  });

  test('the icons are drawn bolder for a result and turn while searching', () => {
    const icons = (status: ProviderState['status']) => {
      row(status, 'https://lichess.org/abc');
      const drawn = [...document.querySelectorAll('svg')].map((icon) => [
        icon
          .getAttribute('class')
          ?.replace(/^lucide \S+ /, '')
          .trim(),
        icon.getAttribute('stroke-width')
      ]);
      const label = document.querySelector('.providerLabel')!.className.trim();
      cleanup();
      return [label, ...drawn];
    };
    assert.deepEqual(icons('idle'), [
      'providerLabel',
      ['providerIcon', '2'],
      ['actionIcon', '2.5']
    ]);
    assert.deepEqual(icons('searching'), [
      'providerLabel',
      ['providerIcon', '2'],
      ['actionIcon loadingIcon', '2.5']
    ]);
    assert.deepEqual(icons('found'), [
      'providerLabel found',
      ['providerIcon found', '2.5'],
      ['actionIcon', '2.5']
    ]);
  });

  test('a database with a login has its own icons', () => {
    render(h(ManualProviderRow, { provider: 'pdb', onOpen: () => {} }));
    assert.deepEqual(
      [...document.querySelectorAll('svg')].map((icon) => [
        icon.getAttribute('class')?.replace(/^lucide \S+ /, ''),
        icon.getAttribute('stroke-width')
      ]),
      [
        ['providerIcon', '2'],
        ['actionIcon', '2.5']
      ]
    );
  });
});
