import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import {
  announceHistoryChange,
  rememberLatestCards,
  rememberPersisted
} from '@/modules/history/store/historyUtils';

import {
  FEN_B,
  FEN_C,
  fresh,
  NINETY_DAYS,
  NOW,
  seedStore,
  settle,
  storedCards
} from '@tests/support/appDataFixtures';
import { actSync, renderHook } from '@tests/support/dom';

describe('history store', () => {
  test('cards are hydrated from the seeded cache and stored cards are merged in', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    const local = fresh(1);
    const other = fresh(2, { fen: FEN_B });
    rememberPersisted([local]);
    rememberLatestCards([local]);
    localStorage.setItem('fen-history', JSON.stringify([local, other]));
    const h = renderHook(() => useHistoryStore());
    assert.equal(h.current.isHydrated, true);
    assert.deepEqual(
      h.current.cards.map(({ id }) => id),
      [1]
    );
    await settle();
    assert.deepEqual(
      h.current.cards.map(({ id }) => id),
      [2, 1]
    );
    h.unmount();
  });

  test('a change is written once, only after the 500 ms debounce', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    t.mock.timers.tick(499);
    await settle();
    assert.deepEqual(
      storedCards().map(({ id }) => id),
      [1]
    );
    t.mock.timers.tick(1);
    await settle();
    assert.deepEqual(
      storedCards()
        .map(({ id }) => id)
        .sort(),
      [1, 2]
    );
    h.unmount();
  });

  test('rapid changes restart the debounce and persist only the last state', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    t.mock.timers.tick(400);
    actSync(() =>
      h.current.setCards((prev) => [fresh(3, { fen: FEN_C }), ...prev])
    );
    t.mock.timers.tick(400);
    await settle();
    assert.deepEqual(
      storedCards().map(({ id }) => id),
      [1]
    );
    t.mock.timers.tick(100);
    await settle();
    assert.deepEqual(
      storedCards()
        .map(({ id }) => id)
        .sort(),
      [1, 2, 3]
    );
    h.unmount();
  });

  test('unmounting cancels the pending write', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    h.unmount();
    t.mock.timers.tick(5000);
    await settle();
    assert.deepEqual(
      storedCards().map(({ id }) => id),
      [1]
    );
  });

  test('save writes immediately without waiting for the debounce', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    h.current.save([fresh(1), fresh(2, { fen: FEN_B })]);
    await settle();
    assert.deepEqual(
      storedCards()
        .map(({ id }) => id)
        .sort(),
      [1, 2]
    );
    h.unmount();
  });

  test('hydration archives stale non-favorites automatically and keeps favorites', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    const stale = fresh(1, { lastActiveAt: NOW - NINETY_DAYS - 1 });
    const edge = fresh(2, { fen: FEN_B, lastActiveAt: NOW - NINETY_DAYS + 1 });
    const favorite = fresh(3, {
      fen: FEN_C,
      isFavorite: true,
      lastActiveAt: NOW - NINETY_DAYS * 2
    });
    seedStore([stale, edge, favorite]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    const byId = Object.fromEntries(h.current.cards.map((c) => [c.id, c]));
    assert.equal(byId[1]?.state, 'archived');
    assert.equal(byId[1]?.archiveSource, 'auto');
    assert.equal(byId[1]?.archivedAt, NOW);
    assert.equal(byId[2]?.state, undefined);
    assert.equal(byId[3]?.state, undefined);
    h.unmount();
  });

  test('the hourly sweep archives a card that turned 90 days old since hydration', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1, { lastActiveAt: NOW - NINETY_DAYS + 1_800_000 })]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    assert.equal(h.current.cards[0]?.state, undefined);
    actSync(() => t.mock.timers.tick(3_600_000));
    await settle();
    assert.equal(h.current.cards[0]?.state, 'archived');
    assert.equal(h.current.cards[0]?.archiveSource, 'auto');
    h.unmount();
  });

  test('a change announced by another tab reloads storage but keeps unsaved local edits', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    localStorage.setItem(
      'fen-history',
      JSON.stringify([fresh(1), fresh(3, { fen: FEN_C })])
    );
    announceHistoryChange();
    await settle();
    assert.deepEqual(h.current.cards.map(({ id }) => id).sort(), [1, 2, 3]);
    h.unmount();
  });

  test('after unmount announcements no longer reload storage', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    h.unmount();
    const reads = mock.method(localStorage, 'getItem');
    announceHistoryChange();
    await settle();
    assert.equal(reads.mock.callCount(), 0);
  });
});
