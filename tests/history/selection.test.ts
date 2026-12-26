import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useArchiveDeletion } from '@/views/history/hooks/useArchiveDeletion';
import { useHistorySelection } from '@/views/history/hooks/useHistorySelection';
import { useHistoryStats } from '@/views/history/hooks/useHistoryStats';
import { formatDate, formatTime } from '@/views/history/utils/formatTimestamp';
import { getHistoryGroups } from '@/views/history/utils/historyTabs';

import { card, FEN_B } from '@tests/support/appDataFixtures';
import { actSync, renderHook } from '@tests/support/dom';

describe('history page formatting', () => {
  test('dates and times are zero padded in the order of the region, with 24 hours', () => {
    const morning = new Date(2024, 0, 5, 9, 7).getTime();
    const afternoon = new Date(2031, 11, 31, 23, 59).getTime();
    assert.deepEqual(
      [
        formatDate(morning),
        formatTime(morning),
        formatDate(afternoon),
        formatTime(afternoon)
      ],
      ['01/05/2024', '09:07', '12/31/2031', '23:59']
    );
  });

  test('midnight is 00:00 and not 24:00', () => {
    assert.equal(formatTime(new Date(2024, 5, 1, 0, 0).getTime()), '00:00');
  });

  test('tab labels carry the exact counts in a fixed order', () => {
    const [group] = getHistoryGroups(3, 0, 12);
    assert.deepEqual(
      group?.items.map(({ id, label }) => [id, label]),
      [
        ['active', 'Active (3)'],
        ['favorites', 'Favorites (0)'],
        ['archive', 'Archive (12)']
      ]
    );
  });
});

describe('history selection', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];

  test('toggle adds then removes an id and tracks hasSelection', () => {
    const h = renderHook(() => useHistorySelection(items));
    assert.deepEqual([...h.current.selectedIds], []);
    assert.equal(h.current.hasSelection, false);
    actSync(() => h.current.toggle(2));
    actSync(() => h.current.toggle(3));
    assert.deepEqual([...h.current.selectedIds], [2, 3]);
    assert.equal(h.current.hasSelection, true);
    actSync(() => h.current.toggle(2));
    assert.deepEqual([...h.current.selectedIds], [3]);
    actSync(() => h.current.toggle(3));
    assert.equal(h.current.hasSelection, false);
    h.unmount();
  });

  test('selectAll selects every current item and clear empties it', () => {
    const h = renderHook(() => useHistorySelection(items));
    actSync(() => h.current.selectAll());
    assert.deepEqual([...h.current.selectedIds], [1, 2, 3]);
    actSync(() => h.current.clear());
    assert.deepEqual([...h.current.selectedIds], []);
    assert.equal(h.current.hasSelection, false);
    h.unmount();
  });

  test('selectAll on an empty list selects nothing', () => {
    const h = renderHook(() => useHistorySelection([]));
    actSync(() => h.current.selectAll());
    assert.deepEqual([...h.current.selectedIds], []);
    assert.equal(h.current.hasSelection, false);
    h.unmount();
  });

  test('ids that leave the list drop out of selectedIds and return with the item', () => {
    const h = renderHook(
      (list: readonly { id: number }[]) => useHistorySelection(list),
      items
    );
    actSync(() => h.current.selectAll());
    h.rerender([{ id: 2 }]);
    assert.deepEqual([...h.current.selectedIds], [2]);
    h.rerender(items);
    assert.deepEqual([...h.current.selectedIds], [1, 2, 3]);
    h.unmount();
  });

  test('selectAll follows the latest list after it changes', () => {
    const h = renderHook(
      (list: readonly { id: number }[]) => useHistorySelection(list),
      items
    );
    h.rerender([{ id: 7 }, { id: 8 }]);
    actSync(() => h.current.selectAll());
    assert.deepEqual([...h.current.selectedIds], [7, 8]);
    h.unmount();
  });

  test('the action callbacks keep their identity across renders', () => {
    const h = renderHook(
      (list: readonly { id: number }[]) => useHistorySelection(list),
      items
    );
    const { clear, toggle } = h.current;
    actSync(() => h.current.toggle(1));
    assert.equal(h.current.clear, clear);
    assert.equal(h.current.toggle, toggle);
    h.unmount();
  });
});

describe('archive deletion', () => {
  function setup() {
    const deleted: number[][] = [];
    let afterDelete = 0;
    const h = renderHook(() =>
      useArchiveDeletion(
        (ids) => deleted.push(ids),
        () => {
          afterDelete++;
        }
      )
    );
    return { h, deleted, afterDeleteCount: () => afterDelete };
  }

  test('a request opens the modal and deletes nothing until confirmed', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.request([4, 5]));
    assert.equal(h.current.showModal, true);
    assert.equal(h.current.targetCount, 2);
    assert.deepEqual(deleted, []);
    assert.equal(afterDeleteCount(), 0);
    h.unmount();
  });

  test('confirm deletes exactly the requested ids, resets the target and closes the modal', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.request([4, 5]));
    actSync(() => h.current.confirm());
    assert.deepEqual(deleted, [[4, 5]]);
    assert.equal(afterDeleteCount(), 1);
    assert.equal(h.current.showModal, false);
    assert.equal(h.current.targetCount, 0);
    actSync(() => h.current.confirm());
    assert.deepEqual(deleted, [[4, 5]]);
    assert.equal(afterDeleteCount(), 1);
    h.unmount();
  });

  test('cancelling keeps the delete callback silent', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.request([9]));
    actSync(() => h.current.setShowModal(false));
    assert.equal(h.current.showModal, false);
    assert.deepEqual(deleted, []);
    assert.equal(afterDeleteCount(), 0);
    h.unmount();
  });

  test('confirm without a prior request deletes nothing', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.confirm());
    assert.deepEqual(deleted, []);
    assert.equal(afterDeleteCount(), 0);
    h.unmount();
  });

  test('do-not-ask-again persists and later requests delete without a modal', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.changeDoNotAskAgain(true));
    assert.equal(h.current.doNotAskAgain, true);
    assert.equal(
      localStorage.getItem('fen-history-skip-delete-confirm'),
      'true'
    );
    actSync(() => h.current.request([1]));
    assert.deepEqual(deleted, [[1]]);
    assert.equal(afterDeleteCount(), 1);
    assert.equal(h.current.showModal, false);
    actSync(() => h.current.changeDoNotAskAgain(false));
    assert.equal(
      localStorage.getItem('fen-history-skip-delete-confirm'),
      'false'
    );
    actSync(() => h.current.request([2]));
    assert.equal(h.current.showModal, true);
    assert.deepEqual(deleted, [[1]]);
    h.unmount();
  });

  test('only the exact stored string "true" skips the confirmation', () => {
    for (const [stored, expected] of [
      ['true', true],
      ['TRUE', false],
      ['1', false],
      ['', false],
      ['false', false]
    ] as const) {
      localStorage.setItem('fen-history-skip-delete-confirm', stored);
      const { h } = setup();
      assert.equal(h.current.doNotAskAgain, expected, stored);
      h.unmount();
    }
  });
});

describe('history stats', () => {
  const active = [
    card(1, { isFavorite: true, tags: ['endgame'] }),
    card(2),
    card(3, { isFavorite: true, fen: FEN_B })
  ];
  const archived = [card(4, { tags: ['study', 'endgame'] })];

  test('counts are exact and favorites are derived from active entries only', () => {
    const h = renderHook(() => useHistoryStats(active, archived, {}));
    assert.deepEqual(h.current.counts, { active: 3, favorites: 2, archive: 1 });
    assert.deepEqual(
      h.current.favoritesData.map(({ id }) => id).sort(),
      [1, 3]
    );
    h.unmount();
  });

  test('known tags merge both lists without duplicates', () => {
    const h = renderHook(() => useHistoryStats(active, archived, {}));
    assert.deepEqual([...h.current.knownTags].sort(), ['endgame', 'study']);
    h.unmount();
  });

  test('favorite filters narrow the favorites list but not the counts', () => {
    const h = renderHook(
      (filters: { tag?: string }) => useHistoryStats(active, archived, filters),
      {}
    );
    h.rerender({ tag: 'endgame' });
    assert.deepEqual(
      h.current.favoritesData.map(({ id }) => id),
      [1]
    );
    assert.deepEqual(h.current.counts, { active: 3, favorites: 2, archive: 1 });
    h.unmount();
  });

  test('empty inputs give zero counts and no tags', () => {
    const h = renderHook(() => useHistoryStats([], [], {}));
    assert.deepEqual(h.current.counts, { active: 0, favorites: 0, archive: 0 });
    assert.deepEqual(h.current.favoritesData, []);
    assert.deepEqual(h.current.knownTags, []);
    h.unmount();
  });
});
