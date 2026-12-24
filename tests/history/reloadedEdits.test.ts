import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createHistoryEntry } from '@/lib/history/entries';
import type { ActiveHistoryEntry } from '@/lib/types';
import { mergeEntries, revise } from '@/modules/history/store/historyRevision';
import {
  compareRevisions,
  getDeviceId,
  nextRevision
} from '@/modules/history/sync/revisionVector';

const START = 5_000_000;

function storedBefore(actor: string): ActiveHistoryEntry {
  const rev = (c: number) => ({ c, a: actor, v: { [actor]: c } });
  return {
    ...createHistoryEntry('8/8/8/8/8/8/8/K6k w - - 0 1', 'manual'),
    title: 'Old',
    isFavorite: true,
    revs: {
      title: rev(START),
      favorite: rev(START + 1),
      lifecycle: rev(START + 2)
    }
  };
}

describe('an edit made after the page was loaded again', () => {
  for (const [who, actor] of [
    ['this device', getDeviceId()],
    ['another device', 'zz-other']
  ] as const)
    test(`replaces what ${who} had stored`, () => {
      const stored = storedBefore(actor);
      const edited = revise(
        {
          ...stored,
          title: 'New',
          isFavorite: false,
          state: 'archived' as const
        },
        stored
      );
      for (const merged of [
        mergeEntries(edited, stored),
        mergeEntries(stored, edited)
      ]) {
        assert.equal(merged.title, 'New');
        assert.equal(merged.isFavorite, false);
        assert.equal(merged.state, 'archived');
        assert.equal(merged.conflicts, undefined);
      }
    });

  test('is later than everything its revision has seen', () => {
    const base = {
      c: START * 2,
      a: 'one',
      v: { one: START * 2, two: START * 3 }
    };
    const next = nextRevision(base, 'two');
    assert.equal(compareRevisions(next, base), 1);
    assert.deepEqual(next, {
      c: START * 3 + 1,
      a: 'two',
      v: { one: START * 2, two: START * 3 + 1 }
    });
  });
});
