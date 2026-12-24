import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { createElement as h } from 'react';

import {
  buildManualDatabaseUrl,
  MANUAL_PROVIDER_HOME_URL
} from '@/modules/editor/database/databaseSearch';
import { useDatabasePanel } from '@/modules/editor/database/hooks/useDatabasePanel';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

let opened: unknown[][] = [];
let notices: string[][] = [];

function Panel({
  fen,
  variant = 'fairy'
}: {
  fen: string;
  variant?: 'standard' | 'fairy';
}) {
  return useDatabasePanel(fen, variant, (message, type) =>
    notices.push([type ?? '', message])
  );
}

const openPdb = () =>
  user.click(screen.getAllByRole('button', { name: /PDB/ })[0]!);

describe('databases that need a login', () => {
  beforeEach(() => {
    opened = [];
    notices = [];
    stubProperty(window, 'open', (...args: unknown[]) => opened.push(args));
  });
  afterEach(() => {
    cleanup();
    restoreStubs();
  });

  test('search the position and explain the login', () => {
    render(h(Panel, { fen: STARTING_FEN }));
    openPdb();
    assert.deepEqual(opened, [
      [
        buildManualDatabaseUrl('pdb', STARTING_FEN),
        '_blank',
        'noopener,noreferrer'
      ]
    ]);
    assert.deepEqual(notices, [
      [
        'info',
        'PDB requires a login on their site. Log in at https://pdb.dieschwalbe.de/, then run the search there.'
      ]
    ]);
  });

  test('open the home page for a fairy position they cannot search', () => {
    render(h(Panel, { fen: '8/8/8/3*2q4/8/8/8/K6k w - - 0 1' }));
    openPdb();
    assert.equal(opened[0]![0], MANUAL_PROVIDER_HOME_URL.pdb);
  });

  test('stand beside the free ones only on the standard board', () => {
    const providers = (variant: 'standard' | 'fairy') => {
      render(h(Panel, { fen: STARTING_FEN, variant }));
      const count = document.querySelectorAll('button').length;
      cleanup();
      return count;
    };
    assert.ok(providers('standard') > providers('fairy'));
  });

  test('are closed only for a fairy position on the standard board', () => {
    const closed = (fen: string, variant: 'standard' | 'fairy') => {
      render(h(Panel, { fen, variant }));
      const { disabled } = document.querySelector('fieldset')!;
      cleanup();
      return disabled;
    };
    const fairy = '8/8/8/3*2q4/8/8/8/K6k w - - 0 1';
    assert.deepEqual(
      [
        closed(STARTING_FEN, 'standard'),
        closed(fairy, 'standard'),
        closed(STARTING_FEN, 'fairy'),
        closed(fairy, 'fairy')
      ],
      [false, true, false, false]
    );
  });
});
