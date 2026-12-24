import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { ActiveHistoryEntry, Revision } from '@/lib/types';
import { mergeEntries } from '@/modules/history/store/historyRevision';
import { nextRevision } from '@/modules/history/sync/revisionVector';

const rev = (c: number, a: string): Revision => ({ c, a, v: { [a]: c } });

const card = (extra: Partial<ActiveHistoryEntry>): ActiveHistoryEntry => ({
  id: 1,
  fen: '8/8/8/8/8/8/8/8 w - - 0 1',
  createdAt: 5,
  lastActiveAt: 5,
  source: 'manual',
  isFavorite: false,
  ...extra
});

function mergeBothWays(x: ActiveHistoryEntry, y: ActiveHistoryEntry) {
  const merged = mergeEntries(x, y);
  assert.deepEqual(mergeEntries(y, x), merged);
  return merged;
}

describe('merging two copies of a card', () => {
  test('concurrent edits keep the later value and record the other', () => {
    const merged = mergeBothWays(
      card({ title: 'Phone', revs: { title: rev(4, 'phone') } }),
      card({ title: 'Laptop', revs: { title: rev(6, 'laptop') } })
    );
    assert.equal(merged.title, 'Laptop');
    assert.deepEqual(merged.conflicts, [
      { field: 'title', value: 'Phone', rev: rev(4, 'phone') }
    ]);
  });

  test('conflicts are listed newest first and once each', () => {
    const conflict = (c: number, a: string) => ({
      field: 'note' as const,
      value: `${a}${c}`,
      rev: rev(c, a)
    });
    const merged = mergeBothWays(
      card({
        title: 'x',
        conflicts: [conflict(2, 'b'), conflict(2, 'a'), conflict(3, 'c')]
      }),
      card({ title: 'y', conflicts: [conflict(9, 'a'), conflict(2, 'b')] })
    );
    assert.deepEqual(
      merged.conflicts?.map(({ value }) => value),
      ['a9', 'c3', 'a2', 'b2']
    );
  });

  test('dates span both copies and a missing update counts as zero', () => {
    const merged = mergeBothWays(
      card({ title: 'x', createdAt: 3, lastActiveAt: 9 }),
      card({ title: 'y', createdAt: 4, lastActiveAt: 7 })
    );
    assert.deepEqual(
      [merged.createdAt, merged.lastActiveAt, merged.updatedAt],
      [3, 9, 0]
    );
  });

  test('later revisions continue after both copies', () => {
    mergeEntries(card({ title: 'x' }), card({ revs: { note: rev(700, 'b') } }));
    assert.equal(nextRevision(undefined, 'me').c, 701);
    mergeEntries(card({ revs: { note: rev(800, 'b') } }), card({ title: 'x' }));
    assert.equal(nextRevision(undefined, 'me').c, 801);
  });

  test('fields without their own revision follow the newest copy', () => {
    for (const [older, newer] of [
      ['manual', 'export'],
      ['export', 'manual']
    ] as const) {
      const merged = mergeBothWays(
        card({ source: older, revs: { note: rev(2, 'a') } }),
        card({ source: newer, revs: { title: rev(3, 'b') } })
      );
      assert.equal(merged.source, newer);
    }
  });

  test('a resolved conflict stays resolved', () => {
    const resolved = rev(9, 'phone');
    const merged = mergeBothWays(
      card({ conflicts: [], revs: { conflicts: resolved } }),
      card({
        conflicts: [{ field: 'title', value: 'Old', rev: rev(2, 'laptop') }],
        revs: { conflicts: rev(3, 'phone') }
      })
    );
    assert.equal('conflicts' in merged, false);
    assert.deepEqual(merged.revs?.conflicts, resolved);
  });
});
