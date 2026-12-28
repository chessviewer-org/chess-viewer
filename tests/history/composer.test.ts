import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';

import { calculateStatus } from '@/lib/history/entries';
import { type ActiveHistoryEntry } from '@/lib/types';
import {
  describePosition,
  sanitizeMeta,
  withMeta
} from '@/modules/history/store/historyMetaCore';
import {
  collectTags,
  filterHistory
} from '@/modules/history/store/historyQuery';
import {
  sanitizeArchive,
  sanitizeEntries
} from '@/modules/history/store/historySanitize';
import {
  getPositionKey,
  mergeImported,
  recordPosition
} from '@/modules/history/store/historySnapshot';

import { A, B, entry, harness, POPEYE } from './historyFixtures';

describe('history composer', () => {
  afterEach(() => mock.timers.reset());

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
    assert.equal(getPositionKey(a), getPositionKey(a.replaceAll('\n', '\r\n')));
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

  test('positions recorded in the same millisecond keep ids of their own', () => {
    mock.timers.enable({ apis: ['Date'], now: 5000 });
    const third = A.replace(' w ', ' b ');
    let history = recordPosition([], A, 'manual');
    history = recordPosition(history, B, 'manual');
    history = recordPosition(history, third, 'drag', 's1');
    assert.deepEqual(history.map(({ id, fen }) => [id, fen]).sort(), [
      [5000, A],
      [5001, B],
      [5002, third]
    ]);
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

  test('a manual save of a new position finishes the running draft in place', () => {
    let history = recordPosition([], A, 'drag', 's1');
    const draftId = history[0]!.id;
    history = recordPosition(history, B, 'manual', 's1');
    assert.deepEqual(
      history.map((e) => [e.id, e.fen, e.source, e.dragSessionId]),
      [[draftId, B, 'manual', undefined]]
    );
    history = recordPosition(history, A, 'drag', 's1');
    assert.equal(history.length, 2);
  });

  test('positions saved without a session never join a draft', () => {
    let history = recordPosition([], A, 'drag', 's1');
    history = recordPosition(history, B, 'export');
    assert.deepEqual(
      history.map((e) => [e.fen, e.source, e.dragSessionId]),
      [
        [B, 'export', undefined],
        [A, 'drag', 's1']
      ]
    );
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

  test('status, source, favourites and the date range each narrow the list', () => {
    const now = Date.now();
    const entries = [
      entry(1, A, {
        createdAt: 100,
        lastActiveAt: now - 1000,
        source: 'manual',
        isFavorite: true
      }),
      entry(2, B, { createdAt: 200, lastActiveAt: 1, source: 'export' }),
      entry(3, A, { createdAt: 300, lastActiveAt: now, source: 'export' })
    ];
    const ids = (filters: Parameters<typeof filterHistory>[1]) =>
      filterHistory(entries, filters).map((e) => e.id);
    assert.deepEqual(ids({ status: calculateStatus(now) }), [3, 1]);
    assert.deepEqual(ids({ source: 'export' }), [3, 2]);
    assert.deepEqual(ids({ favoritesOnly: true }), [1]);
    assert.deepEqual(ids({ dateFrom: 150 }), [3, 2]);
    assert.deepEqual(ids({ dateTo: 250 }), [1, 2]);
    assert.deepEqual(ids({ dateFrom: 150, dateTo: 250, fenSearch: '  ' }), [2]);
  });

  test('title order puts untitled cards last and archived cards by archive time', () => {
    const entries = [
      entry(1, A, { lastActiveAt: 10 }),
      entry(2, B, { title: 'beta', lastActiveAt: 20 }),
      entry(3, A, {
        title: 'Beta',
        lastActiveAt: 5,
        archivedAt: 50
      }),
      entry(4, B, { title: 'alpha', lastActiveAt: 1 })
    ];
    assert.deepEqual(
      filterHistory(entries, { sort: 'title' }).map((e) => e.id),
      [4, 3, 2, 1]
    );
    assert.deepEqual(
      filterHistory(entries, {}).map((e) => e.id),
      [3, 2, 1, 4]
    );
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

  test('a delayed autosave never overwrites a card saved right after the edit', () => {
    const h = harness();
    h.edit(A);
    mock.timers.tick(1000);
    h.session.save(A);
    mock.timers.tick(10_000);
    assert.equal(h.history.length, 1);
    assert.equal(h.history[0]?.source, 'manual');
    assert.equal(h.history[0]?.dragSessionId, undefined);
    assert.equal(h.session.take(), null);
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
});
