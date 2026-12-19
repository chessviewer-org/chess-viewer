import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import type { HistoryConflict } from '@/lib/types';
import { ConflictList } from '@/modules/history/components/ConflictList';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const FEN = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const rev = (c: number) => ({ c, a: 'dev-b', v: { 'dev-b': c } });

function show(conflicts: HistoryConflict[]) {
  const calls: Array<[number, string, string]> = [];
  render(
    h(ConflictList, {
      entry: { id: 7, fen: FEN, conflicts },
      onResolve: (id, conflict, action) =>
        void calls.push([id, conflict.field, action])
    })
  );
  return calls;
}

describe('conflicting versions', () => {
  test('nothing is shown for a card without conflicts', () => {
    show([]);
    assert.equal(
      screen.queryByRole('region', { name: 'Conflicting versions' }),
      null
    );
  });

  test('each version shows its value and offers its own choices', () => {
    const calls = show([
      { field: 'title', value: '', rev: rev(1) },
      { field: 'tags', value: [], rev: rev(2) },
      { field: 'note', value: 'Other note', rev: rev(3) },
      { field: 'composition', value: FEN, rev: rev(4) }
    ]);
    assert.ok(screen.getByRole('region', { name: 'Conflicting versions' }));
    const groups = screen.getAllByRole('group');
    assert.deepEqual(
      groups.map((group) => group.getAttribute('aria-label')),
      ['Other Title', 'Other Tags', 'Other Notes', 'Other Position']
    );
    assert.deepEqual(
      groups.map((group) => group.querySelectorAll('p')[1]!.textContent),
      ['(empty)', '(no tags)', 'Other note', FEN]
    );
    assert.deepEqual(
      groups.map((group) =>
        [...group.querySelectorAll('button')].map((b) => b.textContent)
      ),
      [
        ['Use this', 'Dismiss'],
        ['Use this', 'Dismiss'],
        ['Use this', 'Dismiss'],
        ['Use this', 'Keep as separate card', 'Dismiss']
      ]
    );
    const [, tags, , composition] = groups;
    user.click(tags!.querySelectorAll('button')[0]!);
    user.click(composition!.querySelectorAll('button')[1]!);
    user.click(composition!.querySelectorAll('button')[2]!);
    assert.deepEqual(calls, [
      [7, 'tags', 'use'],
      [7, 'composition', 'copy'],
      [7, 'composition', 'dismiss']
    ]);
  });

  test('long conflict lists show ten versions until all are requested', () => {
    show(
      Array.from({ length: 12 }, (_, i) => ({
        field: 'note' as const,
        value: `v${i}`,
        rev: rev(i + 1)
      }))
    );
    assert.equal(screen.getAllByRole('group').length, 10);
    user.click(screen.getByRole('button', { name: 'Show all 12 versions' }));
    assert.equal(screen.getAllByRole('group').length, 12);
    assert.equal(screen.queryByRole('button', { name: /^Show all/ }), null);
  });
});
