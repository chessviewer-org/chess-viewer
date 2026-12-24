import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';

import { type ActiveHistoryEntry } from '@/lib/types';
import { changeLifecycle } from '@/modules/history/store/historyLifecycle';
import { mergeNewest, revise } from '@/modules/history/store/historyRevision';
import {
  mergeImported,
  resolveConflict
} from '@/modules/history/store/historySnapshot';

import { A, B, entry, harness, rev } from './historyFixtures';

describe('history composer', () => {
  afterEach(() => mock.timers.reset());

  test('editing after a save starts a new draft and keeps the saved card untouched', () => {
    const h = harness();
    h.edit(A);
    mock.timers.tick(3000);
    h.session.save(A);
    const saved = h.history[0]!;
    mock.timers.tick(5000);
    h.edit(B);
    mock.timers.tick(3000);
    assert.equal(h.history.length, 2);
    const kept = h.history.find((e) => e.id === saved.id)!;
    assert.equal(kept.fen, A);
    assert.equal(kept.source, 'manual');
    assert.equal(kept.dragSessionId, undefined);
    const draft = h.history.find((e) => e.id !== saved.id)!;
    assert.equal(draft.fen, B);
    assert.ok(draft.dragSessionId);
    h.edit(A);
    mock.timers.tick(3000);
    assert.equal(h.history.length, 2);
    assert.equal(h.history.find((e) => e.id === draft.id)?.fen, B);
  });

  test('a draft edited A to B and back to A stays a single card', () => {
    const h = harness();
    for (const fen of [A, B, A, B, A]) {
      h.edit(fen);
      mock.timers.tick(3000);
    }
    assert.equal(h.history.length, 1);
    assert.equal(h.history[0]?.fen, A);
  });

  test('closing the tab before the timer fires still yields the unsaved draft', () => {
    const h = harness();
    h.edit(A);
    mock.timers.tick(1000);
    assert.equal(h.history.length, 0);
    const pending = h.session.take();
    assert.equal(pending?.length, 1);
    assert.equal(pending?.[0]?.fen, A);
    assert.equal(h.session.take(), null);
    mock.timers.tick(10_000);
    assert.equal(h.history.length, 0);
  });

  test('every edit starts the waiting time again and leaving ends it', (t) => {
    t.after(() => mock.timers.reset());
    const h = harness();
    h.edit(A);
    mock.timers.tick(2999);
    h.edit(B);
    mock.timers.tick(2999);
    assert.equal(h.history.length, 0);
    mock.timers.tick(1);
    assert.deepEqual(
      h.history.map(({ fen }) => fen),
      [B]
    );
    h.edit(A);
    h.session.save(A);
    const saved = h.history;
    mock.timers.tick(10_000);
    assert.equal(h.history, saved);
    h.edit(B);
    assert.notEqual(h.session.take(), null);
    mock.timers.tick(10_000);
    assert.equal(h.history, saved);
  });

  test('a later edit wins even when the other copy was opened more recently', () => {
    const local = entry(1, A, {
      title: 'Edited offline',
      lastActiveAt: 1200,
      revs: { title: rev(8, 'dev-a', { 'dev-a': 8, 'dev-b': 7 }) }
    });
    const cloud = entry(1, A, {
      title: 'Old title',
      lastActiveAt: 1300,
      revs: { title: rev(7, 'dev-b', { 'dev-b': 7 }) }
    });
    const merged = mergeNewest([cloud], [local]);
    assert.equal(merged[0]?.title, 'Edited offline');
    assert.equal(merged[0]?.lastActiveAt, 1300);
    assert.equal(merged[0]?.conflicts, undefined);
  });

  test('edits to different fields on two devices are both kept', () => {
    const base = entry(1, A, { title: 'Start', tags: ['a'] });
    const deviceA = revise({ ...base, title: 'Title from A' }, base);
    const deviceB = revise({ ...base, tags: ['from-b'] }, base);
    for (const merged of [
      mergeNewest([deviceA], [deviceB]),
      mergeNewest([deviceB], [deviceA])
    ]) {
      assert.equal(merged[0]?.title, 'Title from A');
      assert.deepEqual(merged[0]?.tags, ['from-b']);
      assert.equal(merged[0]?.conflicts, undefined);
    }
  });

  test('two devices editing the same field from the same counter agree and keep both', () => {
    const base = entry(1, A, {
      title: 'Problem',
      revs: { title: rev(7, 'dev-a', { 'dev-a': 7 }) }
    });
    const fromA = {
      ...base,
      title: 'Problem A',
      revs: { title: rev(8, 'dev-a', { 'dev-a': 8 }) }
    };
    const fromB = {
      ...base,
      title: 'Problem B',
      revs: { title: rev(8, 'dev-b', { 'dev-a': 7, 'dev-b': 8 }) }
    };
    const one = mergeNewest([fromA], [fromB])[0]!;
    const two = mergeNewest([fromB], [fromA])[0]!;
    assert.equal(one.title, two.title);
    assert.equal(one.title, 'Problem B');
    assert.deepEqual(
      one.conflicts?.map((c) => c.value),
      ['Problem A']
    );
    assert.deepEqual(one.conflicts, two.conflicts);
  });

  test('a concurrent change missed in a chain of merges is still detected', () => {
    const base = entry(1, A, { title: 'Start' });
    const a = {
      ...base,
      title: 'From A',
      revs: { title: rev(5, 'dev-a', { 'dev-a': 5 }) }
    };
    const c = {
      ...base,
      title: 'From C',
      revs: { title: rev(9, 'dev-c', { 'dev-b': 6, 'dev-c': 9 }) }
    };
    const merged = mergeNewest([a], [c])[0]!;
    assert.equal(merged.title, 'From C');
    assert.equal(merged.conflicts?.[0]?.value, 'From A');
  });

  test('revision counters do not depend on the device clock', () => {
    const remote = entry(1, A, {
      title: 'Remote',
      revs: { title: rev(900, 'dev-z', { 'dev-z': 900 }) }
    });
    mergeNewest([remote], []);
    const local = revise({ ...remote, title: 'Local later edit' }, remote);
    assert.ok((local.revs?.title?.c ?? 0) > 900);
    assert.ok(local.revs?.title && local.revs.title.c < 1_000_000);
    assert.equal(mergeNewest([remote], [local])[0]?.title, 'Local later edit');
    assert.equal(mergeNewest([remote], [local])[0]?.conflicts, undefined);
  });

  test('a resolved conflict stays resolved after merging with an older copy', () => {
    const withConflict = mergeNewest(
      [
        {
          ...entry(1, A),
          title: 'X',
          revs: { title: rev(3, 'dev-a', { 'dev-a': 3 }) }
        }
      ],
      [
        {
          ...entry(1, A),
          title: 'Y',
          revs: { title: rev(3, 'dev-b', { 'dev-b': 3 }) }
        }
      ]
    )[0]!;
    assert.equal(withConflict.conflicts?.length, 1);
    const resolved = resolveConflict(
      [withConflict],
      1,
      withConflict.conflicts[0]!,
      'use'
    )[0]!;
    assert.equal(resolved.conflicts, undefined);
    const again = mergeNewest([resolved], [withConflict])[0]!;
    assert.equal(again.conflicts, undefined);
    assert.equal(again.title, resolved.title);
  });

  test('a conflicting composition can be kept as its own card', () => {
    const merged = mergeNewest(
      [
        {
          ...entry(1, A),
          revs: { composition: rev(3, 'dev-a', { 'dev-a': 3 }) }
        }
      ],
      [
        {
          ...entry(1, B),
          revs: { composition: rev(3, 'dev-b', { 'dev-b': 3 }) }
        }
      ]
    )[0]!;
    const conflict = merged.conflicts![0]!;
    const cards = resolveConflict([merged], 1, conflict, 'copy');
    assert.equal(cards.length, 2);
    assert.deepEqual(cards.map((card) => card.fen).sort(), [A, B].sort());
    assert.equal(cards.find((card) => card.id === 1)?.conflicts, undefined);
  });

  test('resolving a conflict applies, keeps or copies exactly the chosen value', () => {
    const r = rev(4, 'dev-b', { 'dev-b': 4 });
    const conflicts = [
      { field: 'title' as const, value: 'Theirs', rev: r },
      {
        field: 'note' as const,
        value: '',
        rev: rev(5, 'dev-b', { 'dev-b': 5 })
      },
      {
        field: 'tags' as const,
        value: ['mate', 'study'],
        rev: rev(6, 'dev-b', { 'dev-b': 6 })
      },
      {
        field: 'composition' as const,
        value: B,
        rev: rev(7, 'dev-b', { 'dev-b': 7 })
      }
    ];
    const card = entry(1, A, {
      title: 'Mine',
      note: 'Keep?',
      tags: ['old'],
      conflicts
    });
    const cards = [card, entry(2, B)];
    assert.equal(resolveConflict(cards, 99, conflicts[0]!, 'use'), cards);
    const used = (index: number) =>
      resolveConflict(cards, 1, conflicts[index]!, 'use')[0]!;
    assert.equal(used(0).title, 'Theirs');
    assert.equal('note' in used(1), false);
    assert.deepEqual(used(2).tags, ['mate', 'study']);
    assert.equal(used(3).fen, B);
    assert.equal(used(0).conflicts?.length, 3);
    const dismissed = resolveConflict(cards, 1, conflicts[0]!, 'dismiss').find(
      (item) => item.id === 1
    )!;
    assert.equal(dismissed.title, 'Mine');
    assert.deepEqual(
      dismissed.conflicts?.map((item) => item.field),
      ['note', 'tags', 'composition']
    );
    assert.equal(resolveConflict(cards, 1, conflicts[0]!, 'copy').length, 2);
    const copied = resolveConflict(cards, 1, conflicts[3]!, 'copy');
    const copy = copied.find((item) => item.fen === B && item.id !== 2)!;
    assert.equal(copied.length, 3);
    assert.equal(copy.title, 'Mine (other version)');
    assert.deepEqual(copy.tags, ['old']);
    assert.equal(new Set(copied.map((item) => item.id)).size, 3);
    const odd = { field: 'tags' as const, value: 'not a list', rev: r };
    assert.deepEqual(
      resolveConflict([entry(3, A, { conflicts: [odd] })], 3, odd, 'use')[0]!
        .tags,
      []
    );
  });

  test('archiving on one device and editing on another keeps both changes', () => {
    const base = revise(entry(1, A, { title: 'Start' }));
    const archived = changeLifecycle([base], [1], 'archived')[0]!;
    const edited = revise({ ...base, note: 'Edited elsewhere' }, base);
    const merged = mergeNewest([archived], [edited])[0]!;
    assert.equal(merged.state, 'archived');
    assert.equal(merged.note, 'Edited elsewhere');
    assert.equal(merged.title, 'Start');
  });

  test('merging two devices never drops an entry that exists on only one side', () => {
    const merged = mergeNewest([entry(1, A)], [entry(2, B)]);
    assert.deepEqual(merged.map((e) => e.id).sort(), [1, 2]);
  });

  test('importing the same position with new metadata fills gaps without overwriting', () => {
    const existing = [entry(1, A, { title: 'Mine', updatedAt: 5 })];
    const merged = mergeImported(existing, [
      entry(7, A, { title: 'Other', tags: ['tourney'] })
    ]);
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.title, 'Mine');
    assert.deepEqual(merged[0]?.tags, ['tourney']);
    assert.ok((merged[0]?.updatedAt ?? 0) > 5);
  });

  test('importing changes a card only when the copy adds something', () => {
    const favorite = entry(1, A, { isFavorite: true });
    const named = entry(2, B, { title: 'Mine', isFavorite: true });
    const [kept] = mergeImported([named], [entry(9, B, { title: 'Other' })]);
    assert.equal(kept, named);
    const plain = entry(3, A);
    assert.equal(mergeImported([plain], [entry(9, A)])[0], plain);
    const [titled] = mergeImported([favorite], [entry(9, A, { title: 'New' })]);
    assert.deepEqual([titled?.title, titled?.isFavorite], ['New', true]);
    const [starred] = mergeImported(
      [entry(1, A)],
      [entry(9, A, { isFavorite: true })]
    );
    assert.equal(starred?.isFavorite, true);
  });

  test('imported cards that share an id all get their own', () => {
    const merged = mergeImported(
      [],
      [entry(1, A), entry(1, B), entry(1, '8/8/8/8/8/8/8/K6k w - - 0 1')]
    );
    assert.deepEqual(merged.map(({ id }) => id).sort(), [1, 2, 3]);
  });

  test('settling one conflict leaves the other one open', () => {
    const [first, second] = ['One', 'Two'].map((value, index) => ({
      field: 'title' as const,
      value,
      rev: rev(index + 1, `dev-${index}`, { [`dev-${index}`]: index + 1 })
    }));
    const card = entry(1, A, { conflicts: [first!, second!] });
    const [left] = resolveConflict([card], 1, first!, 'dismiss');
    assert.deepEqual(left?.conflicts, [second]);
  });

  test('importing a position twice keeps what the second copy adds', () => {
    const merged = mergeImported(
      [],
      [
        entry(1, A, { tags: ['first'] }),
        entry(2, A, { title: 'Second', tags: ['second'], isFavorite: true })
      ]
    );
    assert.deepEqual(
      merged.map(({ id, title, tags, isFavorite }) => [
        id,
        title,
        tags,
        isFavorite
      ]),
      [[1, 'Second', ['first'], true]]
    );
  });

  test('cards saved with the earlier numeric revision format still merge', () => {
    const legacy = {
      ...entry(1, A, { title: 'Old' }),
      revs: { title: 1200 }
    } as unknown as ActiveHistoryEntry;
    const current = revise({ ...entry(1, A), title: 'New' }, entry(1, A));
    const merged = mergeNewest([legacy], [current])[0]!;
    assert.equal(merged.title, 'New');
    assert.doesNotThrow(() => revise({ ...legacy, note: 'x' }, legacy));
  });

  test('unresolved conflicting versions are never dropped, however many pile up', () => {
    let card: ActiveHistoryEntry = {
      ...entry(1, A),
      title: 'Start',
      revs: { title: rev(1, 'dev-0', { 'dev-0': 1 }) }
    };
    for (let i = 1; i <= 25; i++)
      card = mergeNewest(
        [card],
        [
          {
            ...entry(1, A),
            title: `Version ${i}`,
            revs: { title: rev(1, `dev-${i}`, { [`dev-${i}`]: 1 }) }
          }
        ]
      )[0]!;
    const kept = [card.title, ...(card.conflicts ?? []).map((c) => c.value)];
    assert.equal(new Set(kept).size, 26);
  });
});
