import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';

import { type ActiveHistoryEntry } from '@/shared/types';
import {
  type PulledCard,
  type PushItem,
  type PushResult,
  syncCards,
  type SyncServer,
  type SyncStore
} from '@/shared/utils/cloudSync';
import { createDraftSession } from '@/shared/utils/draftSession';
import { loadCards, type OutboxItem } from '@/shared/utils/historyDb';
import { changeLifecycle } from '@/shared/utils/historyLifecycle';
import {
  describePosition,
  sanitizeArchive,
  sanitizeEntries,
  sanitizeMeta,
  withMeta
} from '@/shared/utils/historyMeta';
import { collectTags, filterHistory } from '@/shared/utils/historyQuery';
import {
  fingerprint,
  mergeEntries,
  mergeNewest,
  revise
} from '@/shared/utils/historyRevision';
import {
  getPositionKey,
  mergeImported,
  recordPosition,
  resolveConflict
} from '@/shared/utils/historySnapshot';
import {
  persistHistory,
  reconcileWithStore,
  rememberPersisted
} from '@/shared/utils/historyUtils';

import {
  captureConsole,
  memoryStorage,
  restoreStubs,
  stubGlobal
} from './support/globals';

describe('history composer', () => {
  const A = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

  const B = '7k/5K2/8/8/8/8/6Q1/8 w - - 0 1';

  const POPEYE = (condition: string, stipulation = 'h#2') =>
    `BeginProblem\nAuthor Test Composer\nTitle Study\nStipulation ${stipulation}\nCondition ${condition}\nPieces White Ke1 Black Ke8\nEndProblem`;

  function entry(
    id: number,
    fen: string,
    extra: Partial<ActiveHistoryEntry> = {}
  ): ActiveHistoryEntry {
    return {
      id,
      fen,
      createdAt: id,
      lastActiveAt: id,
      source: 'manual',
      isFavorite: false,
      ...extra
    };
  }

  test('position key ignores move counters but keeps side, castling and en passant', () => {
    assert.equal(
      getPositionKey(A),
      getPositionKey('7k/5K2/6Q1/8/8/8/8/8 w - - 7 31')
    );
    assert.notEqual(getPositionKey(A), getPositionKey(A.replace(' w ', ' b ')));
    assert.notEqual(
      getPositionKey('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1'),
      getPositionKey('4k3/8/8/8/8/8/8/R3K2R w - - 0 1')
    );
  });

  test('popeye keys keep every condition and normalize only line endings', () => {
    const a = POPEYE('Circe');
    assert.equal(getPositionKey(a), getPositionKey(a.replace(/\n/g, '\r\n')));
    assert.notEqual(getPositionKey(a), getPositionKey(POPEYE('Madrasi')));
    assert.notEqual(getPositionKey(a), getPositionKey(POPEYE('Circe', 'h#3')));
  });

  test('thirty edits in one session keep a single draft card', () => {
    let history: ActiveHistoryEntry[] = [];
    let last = '';
    for (let i = 0; i < 30; i++) {
      const rank = `${i % 8}Q${7 - (i % 8)}`
        .replace(/^0/, '')
        .replace(/0$/, '');
      last = `7k/5K2/8/8/8/8/${rank}/${i < 15 ? '8' : '4R3'} w - - 0 1`;
      history = recordPosition(history, last, 'drag', 'session');
    }
    assert.equal(history.length, 1);
    assert.equal(history[0]?.fen, last);
  });

  test('returning to an earlier position does not duplicate it', () => {
    let history = recordPosition([], A, 'manual');
    history = recordPosition(history, B, 'drag', 's1');
    history = recordPosition(history, A.replace('0 1', '5 9'), 'drag', 's1');
    assert.equal(history.length, 2);
    assert.equal(
      history.filter((e) => getPositionKey(e.fen) === getPositionKey(A)).length,
      1
    );
  });

  test('a manual save is never overwritten by later autosaves', () => {
    let history = recordPosition([], A, 'drag', 's1');
    history = recordPosition(history, A, 'manual');
    assert.equal(history.length, 1);
    assert.equal(history[0]?.source, 'manual');
    assert.equal(history[0]?.dragSessionId, undefined);
    history = recordPosition(history, B, 'drag', 's1');
    assert.equal(history.length, 2);
    assert.ok(history.some((e) => e.fen === A));
  });

  test('favorite and titled drafts are protected from autosave overwrites', () => {
    const draft = entry(1, A, { dragSessionId: 's1', isFavorite: true });
    const history = recordPosition([draft], B, 'drag', 's1');
    assert.equal(history.length, 2);
    assert.ok(history.some((e) => e.fen === A));
  });

  test('metadata is sanitized and clearing a field removes it', () => {
    const meta = sanitizeMeta({
      title: `  ${'t'.repeat(300)} `,
      note: 5,
      tags: [
        'Mate',
        'mate',
        ' ',
        'x'.repeat(80),
        7,
        ...Array.from({ length: 40 }, (_, i) => `t${i}`)
      ]
    });
    assert.equal(meta.title?.length, 120);
    assert.equal(meta.note, undefined);
    assert.equal(meta.tags?.length, 16);
    assert.equal(meta.tags?.[0], 'Mate');
    const cleared = withMeta(entry(1, A, { title: 'x', tags: ['a'] }), {});
    assert.equal('title' in cleared, false);
    assert.equal('tags' in cleared, false);
  });

  test('popeye cards expose author, title, stipulation and conditions', () => {
    const info = describePosition(POPEYE('Circe'));
    assert.equal(info.kind, 'popeye');
    assert.equal(info.author, 'Test Composer');
    assert.equal(info.title, 'Study');
    assert.equal(info.stipulation, 'h#2');
    assert.equal(info.conditions, 'Circe');
    assert.equal(info.pieces, 2);
    assert.equal(describePosition(A).kind, 'standard');
    assert.equal(describePosition(A).pieces, 3);
  });

  test('search covers notes, tags and popeye details; sorting follows the chosen order', () => {
    const entries = [
      entry(1, A, { title: 'Zugzwang study', tags: ['endgame'] }),
      entry(2, B, { note: 'Needs a cook check' }),
      entry(3, POPEYE('Circe'))
    ];
    assert.deepEqual(
      filterHistory(entries, { fenSearch: 'cook' }).map((e) => e.id),
      [2]
    );
    assert.deepEqual(
      filterHistory(entries, { fenSearch: 'composer' }).map((e) => e.id),
      [3]
    );
    assert.deepEqual(
      filterHistory(entries, { tag: 'ENDGAME' }).map((e) => e.id),
      [1]
    );
    assert.deepEqual(
      filterHistory(entries, { kind: 'popeye' }).map((e) => e.id),
      [3]
    );
    assert.deepEqual(
      filterHistory(entries, {}).map((e) => e.id),
      [3, 2, 1]
    );
    assert.deepEqual(
      filterHistory(entries, { sort: 'created' }).map((e) => e.id),
      [3, 2, 1]
    );
    assert.deepEqual(
      filterHistory(entries, { sort: 'title' }).map((e) => e.id),
      [3, 1, 2]
    );
    assert.deepEqual(collectTags(entries), ['endgame']);
  });

  test('importing merges by position, keeps existing data and avoids id clashes', () => {
    const existing = [entry(1, A, { title: 'Mine' }), entry(2, B)];
    const merged = mergeImported(existing, [
      entry(1, '4k3/8/8/8/8/8/8/4K3 w - - 0 1', { note: 'new' }),
      entry(9, A, { title: 'Theirs', note: 'imported note', isFavorite: true })
    ]);
    assert.equal(merged.length, 3);
    const first = merged.find((e) => e.fen === A)!;
    assert.equal(first.title, 'Mine');
    assert.equal(first.note, 'imported note');
    assert.equal(first.isFavorite, true);
    assert.equal(new Set(merged.map((e) => e.id)).size, 3);
  });

  test('imports reject malformed entries instead of trusting them', () => {
    const clean = sanitizeEntries([
      entry(1, A),
      { id: 'x', fen: A },
      { id: 2, fen: 'not a fen' },
      null,
      { id: 3, fen: B, source: 'evil', isFavorite: 'yes', title: 9 }
    ]);
    assert.deepEqual(
      clean.map((e) => e.id),
      [1, 3]
    );
    assert.equal(clean[1]?.source, 'manual');
    assert.equal(clean[1]?.isFavorite, false);
    assert.equal(sanitizeEntries({}).length, 0);
    assert.equal(
      sanitizeArchive([{ ...entry(5, A), archiveSource: 'x' }])[0]
        ?.archiveSource,
      'manual'
    );
  });

  test('imported sync data keeps exactly the well-formed revisions, conflicts and bounded text', () => {
    mock.timers.enable({ apis: ['Date'], now: 5000 });
    const rev = { c: 2, a: 'device-a', v: { 'device-a': 2 } };
    const result = sanitizeEntries([
      {
        ...entry(1, A),
        title: `  ${'t'.repeat(500)}  `,
        note: 42,
        state: 'archived',
        archivedAt: Number.NaN,
        archiveSource: 'evil',
        updatedAt: Number.POSITIVE_INFINITY,
        dragSessionId: 'd'.repeat(65),
        revs: {
          title: rev,
          composition: { c: -1, a: 'x', v: { x: 1 } },
          note: { c: 1, a: 'x'.repeat(65), v: { x: 1 } },
          tags: { c: 1, a: 'x', v: {} },
          bogus: rev
        },
        conflicts: [
          { field: 'title', value: 'x'.repeat(500), rev },
          { field: 'composition', value: 'not a fen', rev },
          { field: 'tags', value: ['a', 'A', ' b  c ', 7], rev },
          { field: 'owner', value: 'root', rev },
          { field: 'note', value: 'n', rev: { c: 1, a: '', v: { '': 1 } } },
          { field: 'note', value: 9, rev }
        ]
      }
    ]);
    assert.deepStrictEqual(result, [
      {
        id: 1,
        fen: A,
        createdAt: 1,
        lastActiveAt: 1,
        source: 'manual',
        isFavorite: false,
        title: 't'.repeat(120),
        state: 'archived',
        archivedAt: 5000,
        archiveSource: 'manual',
        revs: { title: rev },
        conflicts: [
          { field: 'title', value: 'x'.repeat(120), rev },
          { field: 'tags', value: ['a', 'b c'], rev }
        ]
      }
    ]);
  });

  test('a hostile import cannot change any object prototype', () => {
    const hostile: unknown = JSON.parse(
      `[{"id":1,"fen":"${A}","__proto__":{"polluted":true},"revs":{"title":{"c":1,"a":"x","v":{"__proto__":{"polluted":true},"x":1}}}}]`
    );
    const result = sanitizeEntries(hostile);
    assert.equal(Object.hasOwn(Object.prototype, 'polluted'), false);
    assert.equal(result.length, 1);
    const [card] = result;
    assert.ok(card?.revs?.title, 'the valid title revision must survive');
    assert.equal(Object.getPrototypeOf(card), Object.prototype);
    assert.equal(Object.getPrototypeOf(card.revs), Object.prototype);
    assert.deepStrictEqual(card.revs.title, { c: 1, a: 'x', v: { x: 1 } });
    assert.equal(Object.getPrototypeOf(card.revs.title.v), Object.prototype);
    assert.equal('polluted' in card, false);
  });

  afterEach(() => mock.timers.reset());

  function harness() {
    mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
    let history: ActiveHistoryEntry[] = [];
    let fen = A;
    const session = createDraftSession({
      delay: 3000,
      getFen: () => fen,
      getHistory: () => history,
      update: (apply) => {
        history = apply(history);
      },
      isValid: () => true
    });
    return {
      session,
      get history() {
        return history;
      },
      edit(next: string) {
        fen = next;
        session.notify();
      }
    };
  }

  test('a delayed autosave never overwrites a card saved right after the edit', () => {
    const h = harness();
    h.edit(A);
    mock.timers.tick(1000);
    h.session.save(A);
    mock.timers.tick(10_000);
    assert.equal(h.history.length, 1);
    assert.equal(h.history[0]?.source, 'manual');
    assert.equal(h.history[0]?.dragSessionId, undefined);
    assert.equal(h.session.isPending(), false);
  });

  test('saving while the latest edit is still pending promotes the same card', () => {
    const h = harness();
    h.edit(A);
    mock.timers.tick(3000);
    const draftId = h.history[0]?.id;
    h.edit(B);
    h.session.save(B);
    mock.timers.tick(10_000);
    assert.equal(h.history.length, 1);
    assert.equal(h.history[0]?.id, draftId);
    assert.equal(h.history[0]?.fen, B);
    assert.equal(h.history[0]?.source, 'manual');
  });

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

  const rev = (c: number, a: string, v: Record<string, number>) => ({
    c,
    a,
    v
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
      withConflict.conflicts![0]!,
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

describe('history storage', () => {
  const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

  afterEach(restoreStubs);

  function position(id: number, extra: Partial<ActiveHistoryEntry> = {}) {
    return revise({
      id,
      fen: FEN,
      createdAt: id,
      lastActiveAt: id,
      source: 'manual' as const,
      isFavorite: false,
      ...extra
    });
  }

  function setup() {
    const values = new Map<string, string>();
    stubGlobal('localStorage', memoryStorage(values));
    rememberPersisted([]);
    const stored = () =>
      JSON.parse(values.get('fen-history') ?? '[]') as ActiveHistoryEntry[];
    return { values, stored };
  }

  const ids = (cards: ActiveHistoryEntry[]) =>
    cards.map((card) => card.id).sort((a, b) => a - b);

  test('history has no entry limit and stays complete locally', async () => {
    const { stored } = setup();
    const entries = Array.from({ length: 5000 }, (_, i) => position(i + 1));
    await persistHistory(entries);
    assert.equal(stored().length, 5000);
    assert.equal((await loadCards()).length, 5000);
  });

  test('old separate archive data is folded into the card list as archived', async () => {
    const { values } = setup();
    values.set('fen-history', JSON.stringify([position(1)]));
    values.set(
      'fen-archive',
      JSON.stringify([{ ...position(2), archivedAt: 5, archiveSource: 'auto' }])
    );
    const cards = await loadCards();
    assert.deepEqual(ids(cards), [1, 2]);
    assert.equal(cards.find((card) => card.id === 2)?.state, 'archived');
  });

  test('a stale tab saves only its own changes and never wipes another tab', async () => {
    const { values, stored } = setup();
    const first = [position(3), position(2), position(1)];
    await persistHistory(first);
    values.set('fen-history', JSON.stringify([position(9), ...first]));
    await persistHistory([position(4), ...first]);
    assert.deepEqual(ids(stored()), [1, 2, 3, 4, 9]);
  });

  test('archiving keeps the card and its content instead of deleting it', async () => {
    const { stored } = setup();
    const cards = [position(1, { title: 'Study' }), position(2)];
    await persistHistory(cards);
    await persistHistory(changeLifecycle(cards, [1], 'archived'));
    const saved = stored().find((card) => card.id === 1);
    assert.equal(saved?.state, 'archived');
    assert.equal(saved?.title, 'Study');
    assert.deepEqual(ids(stored()), [1, 2]);
  });

  test('a stale write from another tab cannot undo a newer edit in storage', async () => {
    const { stored } = setup();
    const base = position(1, { title: 'Start' });
    await persistHistory([base]);
    const newer = revise({ ...base, title: 'Newer title' }, base);
    await persistHistory([newer]);
    rememberPersisted([]);
    const adopted = await persistHistory([base]);
    assert.equal(stored()[0]?.title, 'Newer title');
    assert.equal(adopted[0]?.title, 'Newer title');
  });

  test('reconciling keeps local unsaved edits and adopts changes made in other tabs', () => {
    setup();
    const base = [position(1), position(2)];
    rememberPersisted(base);
    const edited = revise({ ...base[1]!, title: 'Local edit' }, base[1]!);
    const local = [base[0]!, edited, position(5)];
    const stored = [...base, position(8)];
    const merged = reconcileWithStore(local, stored);
    assert.deepEqual(ids(merged), [1, 2, 5, 8]);
    assert.equal(merged.find((e) => e.id === 2)?.title, 'Local edit');
    assert.deepEqual(ids(reconcileWithStore(base, [base[0]!])), [1]);
  });
});

describe('history cloud sync', () => {
  type Card = ActiveHistoryEntry;

  const FEN = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

  const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

  class Server implements SyncServer {
    rows = new Map<number, { card: Card; version: number; seq: number }>();
    seq = 0;
    online = true;

    private check() {
      if (!this.online) throw new Error('offline');
    }

    async push(items: PushItem[]): Promise<PushResult[]> {
      this.check();
      return items.map(({ id, base, card }) => {
        const row = this.rows.get(id);
        if (!row || row.version === base) {
          const version = (row?.version ?? 0) + 1;
          this.rows.set(id, { card: clone(card), version, seq: ++this.seq });
          return { id, status: 'ok', version, card: null };
        }
        return {
          id,
          status: 'conflict',
          version: row.version,
          card: clone(row.card)
        };
      });
    }

    async pull(since: number, limit: number): Promise<PulledCard[]> {
      this.check();
      return [...this.rows.values()]
        .filter((row) => row.seq > since)
        .sort((a, b) => a.seq - b.seq)
        .slice(0, limit)
        .map((row) => ({
          card: clone(row.card),
          version: row.version,
          seq: row.seq
        }));
    }
  }

  class Device implements SyncStore {
    cards = new Map<number, Card>();
    sync = new Map<
      number,
      { version: number; dirty: boolean; token: number }
    >();
    cursor = 0;

    edit(card: Card) {
      const previous = this.cards.get(card.id);
      const next = previous ? mergeEntries(card, previous) : card;
      this.cards.set(card.id, next);
      const state = this.sync.get(card.id);
      this.sync.set(card.id, {
        version: state?.version ?? 0,
        dirty: true,
        token: (state?.token ?? 0) + 1
      });
    }

    get(id: number): Card {
      return this.cards.get(id)!;
    }

    async outbox(): Promise<OutboxItem[]> {
      return [...this.sync.entries()].flatMap(([id, state]) =>
        state.dirty
          ? [
              {
                card: clone(this.get(id)),
                version: state.version,
                token: state.token
              }
            ]
          : []
      );
    }

    async applyRemote(remote: { card: Card; version: number }[]) {
      const changed: Card[] = [];
      for (const { card, version } of remote) {
        const previous = this.cards.get(card.id);
        const next = previous ? mergeEntries(card, previous) : card;
        const differs = fingerprint(next) !== fingerprint(card);
        if (!previous || fingerprint(previous) !== fingerprint(next)) {
          this.cards.set(card.id, next);
          changed.push(next);
        }
        const state = this.sync.get(card.id);
        this.sync.set(card.id, {
          version,
          dirty: differs || (state?.dirty ?? false),
          token: (state?.token ?? 0) + (differs ? 1 : 0)
        });
      }
      return changed;
    }

    async acknowledge(acks: { id: number; version: number; token: number }[]) {
      for (const ack of acks) {
        const state = this.sync.get(ack.id);
        if (!state) continue;
        this.sync.set(ack.id, {
          version: ack.version,
          dirty: state.token === ack.token ? false : state.dirty,
          token: state.token
        });
      }
    }

    run(server: Server) {
      return syncCards(this, server, {
        get: () => this.cursor,
        set: (seq) => {
          this.cursor = seq;
        }
      });
    }
  }

  function card(extra: Partial<Card> = {}): Card {
    return revise({
      id: 1,
      fen: FEN,
      createdAt: 1,
      lastActiveAt: 1,
      source: 'manual',
      isFavorite: false,
      ...extra
    });
  }

  async function connected() {
    const server = new Server();
    const a = new Device();
    const b = new Device();
    a.edit(card({ title: 'Start', tags: ['draft'] }));
    await a.run(server);
    await b.run(server);
    return { server, a, b };
  }

  test('a card created on one device reaches the other', async () => {
    const { a, b, server } = await connected();
    assert.equal(b.get(1).title, 'Start');
    assert.equal(server.rows.get(1)?.version, 1);
    assert.deepEqual(await a.outbox(), []);
    assert.deepEqual(await b.outbox(), []);
  });

  test('offline edits to different fields on two devices both survive in the cloud', async () => {
    const { server, a, b } = await connected();
    server.online = false;
    a.edit(revise({ ...a.get(1), title: 'Title from A' }, a.get(1)));
    b.edit(revise({ ...b.get(1), tags: ['from-b'] }, b.get(1)));
    await assert.rejects(a.run(server));
    server.online = true;
    await a.run(server);
    await b.run(server);
    await a.run(server);
    for (const device of [a, b]) {
      assert.equal(device.get(1).title, 'Title from A');
      assert.deepEqual(device.get(1).tags, ['from-b']);
    }
    assert.equal(server.rows.get(1)?.card.title, 'Title from A');
    assert.deepEqual(server.rows.get(1)?.card.tags, ['from-b']);
  });

  test('a stale device cannot overwrite the cloud; it merges and retries', async () => {
    const { server, a, b } = await connected();
    a.edit(revise({ ...a.get(1), note: 'Solution: 1.Qg7#' }, a.get(1)));
    await a.run(server);
    const stale = b.get(1);
    b.edit(revise({ ...stale, isFavorite: true }, stale));
    const before = server.rows.get(1)!.version;
    await syncCards(b, server, { get: () => 0, set: () => {} });
    const row = server.rows.get(1)!;
    assert.equal(row.card.note, 'Solution: 1.Qg7#');
    assert.equal(row.card.isFavorite, true);
    assert.ok(row.version > before);
  });

  test('the same field edited on two devices converges and keeps the losing text', async () => {
    const { server, a, b } = await connected();
    server.online = false;
    a.edit(revise({ ...a.get(1), title: 'Problem A' }, a.get(1), 'dev-a'));
    b.edit(revise({ ...b.get(1), title: 'Problem B' }, b.get(1), 'dev-b'));
    server.online = true;
    await a.run(server);
    await b.run(server);
    await a.run(server);
    assert.equal(a.get(1).title, b.get(1).title);
    assert.equal(server.rows.get(1)?.card.title, a.get(1).title);
    const kept = [
      a.get(1).title,
      ...(a.get(1).conflicts ?? []).map((c) => c.value)
    ];
    assert.deepEqual(kept.sort(), ['Problem A', 'Problem B']);
    assert.deepEqual(a.get(1).conflicts, b.get(1).conflicts);
  });

  test('archiving on one device while another edits keeps the card archived with the edit', async () => {
    const { server, a, b } = await connected();
    server.online = false;
    a.edit(changeLifecycle([a.get(1)], [1], 'archived')[0]!);
    b.edit(revise({ ...b.get(1), note: 'New idea' }, b.get(1)));
    server.online = true;
    await a.run(server);
    await b.run(server);
    await a.run(server);
    for (const device of [a, b]) {
      assert.equal(device.get(1).state, 'archived');
      assert.equal(device.get(1).note, 'New idea');
    }
  });

  test('a deleted card stays deleted when an old offline copy comes back', async () => {
    const { server, a, b } = await connected();
    a.edit(changeLifecycle([a.get(1)], [1], 'deleted')[0]!);
    await a.run(server);
    const old = clone(b.get(1));
    const c = new Device();
    c.edit(old);
    await c.run(server);
    await b.run(server);
    assert.equal(server.rows.get(1)?.card.state, 'deleted');
    assert.equal(b.get(1).state, 'deleted');
    assert.equal(c.get(1).state, 'deleted');
  });

  test('an edit made while a push is in flight stays queued for the next round', async () => {
    const { server, a } = await connected();
    a.edit(revise({ ...a.get(1), title: 'First' }, a.get(1)));
    const [item] = await a.outbox();
    const [result] = await server.push([
      { id: 1, base: item!.version, card: item!.card }
    ]);
    a.edit(revise({ ...a.get(1), title: 'Second' }, a.get(1)));
    await a.acknowledge([
      { id: 1, version: result!.version, token: item!.token }
    ]);
    assert.equal((await a.outbox()).length, 1);
    await a.run(server);
    assert.equal(server.rows.get(1)?.card.title, 'Second');
    assert.deepEqual(await a.outbox(), []);
  });

  test('a wrong local base version recovers through a conflict instead of looping', async () => {
    const { server, a } = await connected();
    a.edit(revise({ ...a.get(1), title: 'Recovered' }, a.get(1)));
    a.sync.set(1, { ...a.sync.get(1)!, version: 99 });
    await a.run(server);
    assert.equal(server.rows.get(1)?.card.title, 'Recovered');
    assert.deepEqual(await a.outbox(), []);
  });

  test('a card the server rejects as too large stays queued without blocking others', async (context) => {
    const warned = captureConsole(context, 'warn');
    const { server, a } = await connected();
    const push = server.push.bind(server);
    server.push = async (items) =>
      (await push(items.filter((item) => item.id !== 2))).concat(
        items
          .filter((item) => item.id === 2)
          .map((item) => ({
            id: item.id,
            status: 'too-large' as const,
            version: 0,
            card: null
          }))
      );
    a.edit(card({ id: 2, title: 'Huge' }));
    a.edit(revise({ ...a.get(1), title: 'Small edit' }, a.get(1)));
    await a.run(server);
    assert.equal(server.rows.get(1)?.card.title, 'Small edit');
    assert.equal(server.rows.has(2), false);
    assert.deepEqual(
      (await a.outbox()).map((item) => item.card.id),
      [2]
    );
    assert.deepEqual(warned(), [
      '1 history cards are too large to sync and stay on this device.'
    ]);
  });
});
