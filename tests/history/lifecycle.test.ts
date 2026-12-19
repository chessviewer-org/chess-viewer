import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { useDraftAutosave } from '@/modules/editor/hooks/useDraftAutosave';
import { useFENHistory } from '@/views/history/hooks/useFENHistory';

import {
  FEN_A,
  FEN_B,
  FEN_C,
  fresh,
  NOW,
  seedStore,
  settle,
  storedCards
} from '@tests/support/appDataFixtures';
import { actSync, renderHook } from '@tests/support/dom';
import { stubGlobal } from '@tests/support/globals';

describe('FEN history lifecycle', () => {
  function setup(t: TestContext, cards: ActiveHistoryEntry[]) {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore(cards);
    return renderHook(() => useFENHistory({}, {}));
  }
  const ids = (list: { id: number }[]) => list.map(({ id }) => id);

  test('archive moves entries to the archive and reactivate brings them back', async (t) => {
    const h = setup(t, [
      fresh(1),
      fresh(2, { fen: FEN_B }),
      fresh(3, { fen: FEN_C })
    ]);
    await settle();
    actSync(() => h.current.archiveHistoryEntries([1, 3]));
    assert.deepEqual(ids(h.current.rawHistory), [2]);
    assert.deepEqual(ids(h.current.rawArchive).sort(), [1, 3]);
    assert.equal(h.current.rawArchive[0]?.archiveSource, 'manual');
    t.mock.timers.tick(10);
    actSync(() => h.current.reactivateArchivedEntries([3]));
    assert.deepEqual(ids(h.current.rawHistory).sort(), [2, 3]);
    assert.deepEqual(ids(h.current.rawArchive), [1]);
    const revived = h.current.rawHistory.find((c) => c.id === 3);
    assert.equal(revived?.state, undefined);
    assert.equal(revived?.archivedAt, undefined);
    assert.equal(revived?.lastActiveAt, NOW + 10);
    h.unmount();
  });

  test('deleting from the archive removes the entry from every list and is not undone by reload', async (t) => {
    const h = setup(t, [fresh(1), fresh(2, { fen: FEN_B })]);
    await settle();
    actSync(() => h.current.archiveHistoryEntries([1]));
    actSync(() => h.current.deleteFromArchive([1]));
    assert.deepEqual(ids(h.current.rawArchive), []);
    assert.deepEqual(ids(h.current.rawHistory), [2]);
    t.mock.timers.tick(500);
    await settle();
    const stored = storedCards().find((c) => c.id === 1);
    assert.equal(stored?.state, 'deleted');
    h.unmount();
  });

  test('lifecycle changes ignore unknown ids and entries already in the target state', async (t) => {
    const h = setup(t, [fresh(1), fresh(2, { fen: FEN_B })]);
    await settle();
    const before = h.current.rawHistory;
    actSync(() => h.current.reactivateArchivedEntries([1, 2, 99]));
    assert.deepEqual(h.current.rawHistory, before);
    actSync(() => h.current.archiveHistoryEntries([]));
    assert.deepEqual(h.current.rawHistory, before);
    h.unmount();
  });

  test('setFavorite toggles only the listed ids and is a no-op when the value already matches', async (t) => {
    const h = setup(t, [fresh(1), fresh(2, { fen: FEN_B, isFavorite: true })]);
    await settle();
    const untouched = h.current.rawHistory.find((c) => c.id === 2);
    actSync(() => h.current.setFavorite([1, 2], true));
    assert.deepEqual(
      h.current.rawHistory.map(({ id, isFavorite }) => [id, isFavorite]).sort(),
      [
        [1, true],
        [2, true]
      ]
    );
    assert.equal(
      h.current.rawHistory.find((c) => c.id === 2),
      untouched
    );
    actSync(() => h.current.setFavorite([2], false));
    assert.deepEqual(
      h.current.rawHistory.map(({ id, isFavorite }) => [id, isFavorite]).sort(),
      [
        [1, true],
        [2, false]
      ]
    );
    h.unmount();
  });

  test('updateMeta replaces title, note and tags with sanitized values', async (t) => {
    const h = setup(t, [fresh(1, { title: 'old', note: 'n', tags: ['x'] })]);
    await settle();
    actSync(() =>
      h.current.updateMeta(1, { title: '  New  ', tags: ['a', 'A', 'b'] })
    );
    const updated = h.current.rawHistory[0];
    assert.equal(updated?.title, 'New');
    assert.equal(updated?.note, undefined);
    assert.deepEqual(updated?.tags, ['a', 'b']);
    h.unmount();
  });

  test('importEntries merges new positions and folds duplicates into the existing entry', async (t) => {
    const h = setup(t, [fresh(1)]);
    await settle();
    actSync(() =>
      h.current.importEntries([
        fresh(50, { title: 'Imported duplicate' }),
        fresh(51, { fen: FEN_B })
      ])
    );
    assert.equal(h.current.rawHistory.length, 2);
    assert.equal(
      h.current.rawHistory.find((c) => c.fen === FEN_A)?.title,
      'Imported duplicate'
    );
    assert.equal(
      h.current.rawHistory.some((c) => c.fen === FEN_B),
      true
    );
    h.unmount();
  });

  test('filters apply to the derived lists while raw lists stay complete', async (t) => {
    const cards = [fresh(1, { tags: ['keep'] }), fresh(2, { fen: FEN_B })];
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore(cards);
    const h = renderHook(
      (filters: { tag?: string }) => useFENHistory(filters, {}),
      {}
    );
    await settle();
    assert.deepEqual(ids(h.current.fenHistory), [2, 1]);
    h.rerender({ tag: 'keep' });
    assert.deepEqual(ids(h.current.fenHistory), [1]);
    assert.deepEqual(ids(h.current.rawHistory).sort(), [1, 2]);
    h.unmount();
  });
});

describe('draft autosave', () => {
  function setup(
    t: TestContext,
    options: {
      hydrated?: boolean;
      fen?: string;
      cards?: ActiveHistoryEntry[];
    } = {}
  ) {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW });
    const documentFake = stubGlobal(
      'document',
      Object.assign(new EventTarget(), { hidden: false })
    );
    const windowFake = stubGlobal('window', new EventTarget());
    const updates: ((cards: ActiveHistoryEntry[]) => ActiveHistoryEntry[])[] =
      [];
    const saved: ActiveHistoryEntry[][] = [];
    const flushed: unknown[] = [];
    const cardsRef = { current: options.cards ?? [] };
    const hydratedRef = { current: options.hydrated ?? true };
    const h = renderHook(
      (fen: string) =>
        useDraftAutosave({
          fen,
          cardsRef,
          hydratedRef,
          setCards: (next) => {
            if (typeof next === 'function') updates.push(next);
            else flushed.push(next);
          },
          save: (cards) => saved.push(cards)
        }),
      options.fen ?? FEN_A
    );
    return {
      h,
      updates,
      saved,
      flushed,
      documentFake,
      windowFake,
      hydratedRef,
      cardsRef
    };
  }

  test('saveManualFen records a manual position through the state updater', (t) => {
    const { h, updates } = setup(t);
    actSync(() => h.current.saveManualFen(FEN_B));
    assert.equal(updates.length, 1);
    const [entry, ...rest] = updates[0]?.([]) ?? [];
    assert.equal(rest.length, 0);
    assert.equal(entry?.fen, FEN_B);
    assert.equal(entry?.source, 'manual');
    h.unmount();
  });

  test('saveManualFen ignores invalid positions', (t) => {
    const { h, updates } = setup(t);
    actSync(() => h.current.saveManualFen('not a fen'));
    actSync(() => h.current.saveManualFen(''));
    assert.equal(updates.length, 0);
    h.unmount();
  });

  test('a drag is recorded 3000 ms after the last notification using the latest fen', (t) => {
    const { h, updates } = setup(t);
    actSync(() => h.current.notifyDragAction());
    t.mock.timers.tick(2999);
    assert.equal(updates.length, 0);
    h.rerender(FEN_C);
    actSync(() => h.current.notifyDragAction());
    t.mock.timers.tick(2999);
    assert.equal(updates.length, 0);
    t.mock.timers.tick(1);
    assert.equal(updates.length, 1);
    const [entry] = updates[0]?.([]) ?? [];
    assert.equal(entry?.fen, FEN_C);
    assert.equal(entry?.source, 'drag');
    h.unmount();
  });

  test('unmounting with a pending drag saves it once and cancels the timer', (t) => {
    const { h, updates, saved } = setup(t);
    actSync(() => h.current.notifyDragAction());
    h.unmount();
    assert.equal(saved.length, 1);
    assert.deepEqual(
      saved[0]?.map(({ fen, source }) => [fen, source]),
      [[FEN_A, 'drag']]
    );
    t.mock.timers.tick(10_000);
    assert.equal(updates.length, 0);
  });

  test('unmounting without a pending drag saves nothing', (t) => {
    const { h, saved } = setup(t);
    h.unmount();
    assert.deepEqual(saved, []);
  });

  test('unmounting before hydration discards the pending drag instead of saving', (t) => {
    const { h, saved, updates } = setup(t, { hydrated: false });
    actSync(() => h.current.notifyDragAction());
    h.unmount();
    assert.deepEqual(saved, []);
    t.mock.timers.tick(10_000);
    assert.equal(updates.length, 0);
  });

  test('pagehide flushes a pending drag into state and storage', (t) => {
    const { h, saved, flushed, windowFake } = setup(t);
    actSync(() => h.current.notifyDragAction());
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.equal(flushed.length, 1);
    assert.equal(saved.length, 1);
    assert.equal(saved[0], flushed[0]);
    h.unmount();
  });

  test('pagehide without a pending drag saves the current cards', (t) => {
    const cards = [fresh(1)];
    const { h, saved, flushed, windowFake } = setup(t, { cards });
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(flushed, []);
    assert.equal(saved.length, 1);
    assert.equal(saved[0], cards);
    h.unmount();
  });

  test('pagehide before hydration saves nothing', (t) => {
    const { h, saved, windowFake } = setup(t, { hydrated: false });
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(saved, []);
    h.unmount();
  });

  test('visibilitychange flushes only when the document is hidden', (t) => {
    const { h, saved, documentFake } = setup(t);
    documentFake.dispatchEvent(new Event('visibilitychange'));
    assert.equal(saved.length, 0);
    documentFake.hidden = true;
    documentFake.dispatchEvent(new Event('visibilitychange'));
    assert.equal(saved.length, 1);
    h.unmount();
  });

  test('listeners are removed on unmount', (t) => {
    const { h, saved, documentFake, windowFake } = setup(t);
    h.unmount();
    documentFake.hidden = true;
    documentFake.dispatchEvent(new Event('visibilitychange'));
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(saved, []);
  });
});
