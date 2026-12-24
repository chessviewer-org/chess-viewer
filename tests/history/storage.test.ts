import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { type ActiveHistoryEntry } from '@/lib/types';
import { plainText } from '@/lib/utils/plainText';
import {
  setAccountOwner,
  subscribeAccountOwner
} from '@/modules/auth/core/accountOwner';
import { loadCards } from '@/modules/history/store/historyDb';
import { changeLifecycle } from '@/modules/history/store/historyLifecycle';
import {
  describePosition,
  normalizeTags,
  sanitizeMeta
} from '@/modules/history/store/historyMetaCore';
import { revise } from '@/modules/history/store/historyRevision';
import {
  persistHistory,
  reconcileWithStore,
  rememberPersisted
} from '@/modules/history/store/historyUtils';

import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

import './historyFixtures';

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
    await persistHistory([base]);
    assert.equal(stored()[0]?.title, 'Newer title');
  });

  test('reconciling keeps local unsaved edits and adopts changes made in other tabs', () => {
    setup();
    const base = [position(1), position(2)];
    rememberPersisted(base);
    const edited = revise({ ...base[1]!, title: 'Local edit' }, base[1]);
    const local = [base[0]!, edited, position(5)];
    const stored = [...base, position(8)];
    const merged = reconcileWithStore(local, stored);
    assert.deepEqual(ids(merged), [1, 2, 5, 8]);
    assert.equal(merged.find((e) => e.id === 2)?.title, 'Local edit');
    assert.deepEqual(ids(reconcileWithStore(base, [base[0]!])), [1]);
  });
});

describe('plain text fields', () => {
  test('collapses whitespace, keeps markup characters and cuts at the limit', () => {
    assert.equal(plainText('  Ada \n\t <b>Lee</b>  ', 60), 'Ada <b>Lee</b>');
    assert.equal(plainText('Evening<script>', 10), 'Evening<sc');
    assert.equal(plainText('one two', 4), 'one');
    assert.equal(plainText('   ', 10), '');
  });

  test('tags are deduplicated case-insensitively after cleaning', () => {
    assert.deepEqual(
      normalizeTags([' Mate  in 2 ', 'mate in 2', 7, '', 'Fairy']),
      ['Mate in 2', 'Fairy']
    );
  });

  test('titles, notes and tags are cut at their limits', () => {
    const meta = sanitizeMeta({
      title: 't'.repeat(121),
      note: 'n'.repeat(4001),
      tags: Array.from({ length: 17 }, (_, tag) =>
        String.fromCharCode(97 + tag).repeat(33)
      )
    });
    assert.deepEqual(
      [meta.title?.length, meta.note?.length, meta.tags?.length],
      [120, 4000, 16]
    );
    assert.deepEqual([...new Set(meta.tags?.map((tag) => tag.length))], [32]);
  });

  test('positions tell their side to move only when they have one', () => {
    const kings = '8/8/8/8/8/8/8/K6k';
    assert.deepEqual(describePosition(`${kings} b - - 0 1`), {
      kind: 'standard',
      pieces: 2,
      sideToMove: 'b'
    });
    assert.equal(describePosition(`${kings} w`).sideToMove, 'w');
    assert.equal('sideToMove' in describePosition(kings), false);
    assert.equal('sideToMove' in describePosition(`${kings} x`), false);
    assert.equal(
      describePosition(`${kings} w`),
      describePosition(`${kings} w`)
    );
  });

  test('a listener hears owner changes until it leaves', () => {
    const heard: Array<[string | null, string | null]> = [];
    const leave = subscribeAccountOwner((next, previous) =>
      heard.push([next, previous])
    );
    setAccountOwner('u1');
    setAccountOwner('u1');
    leave();
    setAccountOwner(null);
    assert.deepEqual(heard, [['u1', null]]);
  });
});
