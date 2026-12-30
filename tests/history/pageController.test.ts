import assert from 'node:assert/strict';
import { afterEach, describe, mock, test, type TestContext } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { useFenHistoryPage } from '@/views/history/hooks/useFenHistoryPage';

import {
  downloads,
  FEN_A,
  FEN_B,
  FEN_C,
  fresh,
  NOW,
  seedStore,
  settle
} from '@tests/support/appDataFixtures';
import { actAsync, actSync, renderHookWithin } from '@tests/support/dom';
import { memoryStorage, stubGlobal } from '@tests/support/globals';

describe('history page controller', () => {
  afterEach(() => sessionStorage.clear());

  const FAIRY = '8/8/8/3k4/8/4K3/3C4/8 w - - 0 1';

  async function setup(
    t: TestContext,
    cards: ActiveHistoryEntry[] = [
      fresh(1),
      fresh(2, { fen: FEN_B, isFavorite: true }),
      fresh(3, { fen: FEN_C })
    ]
  ) {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore(cards);
    const events = new EventTarget();
    const back = mock.fn();
    const navigations: string[] = [];
    const location = { pathname: '/history' };
    const history = {
      back,
      pushState: (_state: unknown, _title: string, url: string) => {
        navigations.push(url);
      }
    };
    stubGlobal(
      'window',
      Object.assign(events, { history, location, localStorage })
    );
    const h = renderHookWithin(BoardAppearanceProvider, useFenHistoryPage);
    await settle();
    const escape = () =>
      actSync(() => {
        events.dispatchEvent(
          Object.assign(new Event('keydown'), { key: 'Escape' })
        );
      });
    return { h, back, navigations, escape };
  }

  const ids = (list: { id: number }[]) => list.map(({ id }) => id).sort();

  test('the tab and its filters are kept for the next visit', async (t) => {
    stubGlobal('sessionStorage', memoryStorage());
    const first = await setup(t);
    actSync(() => first.h.current.setActiveTab('favorites'));
    actSync(() =>
      first.h.current.setActiveFilters({ tag: 'mate', dateFrom: 5 })
    );
    first.h.unmount();
    const again = renderHookWithin(BoardAppearanceProvider, useFenHistoryPage);
    assert.equal(again.current.activeTab, 'favorites');
    assert.deepEqual(again.current.activeFilters, { tag: 'mate', dateFrom: 5 });
    actSync(() => again.current.setActiveTab('active'));
    assert.deepEqual(again.current.activeFilters, {});
    again.unmount();
    sessionStorage.setItem('cv_history_tab', '"gone"');
    sessionStorage.setItem(
      'cv_history_filters_active',
      '{"tag":5,"dateTo":"x","sort":"oldest","other":1}'
    );
    const cleaned = renderHookWithin(
      BoardAppearanceProvider,
      useFenHistoryPage
    );
    assert.equal(cleaned.current.activeTab, 'active');
    assert.deepEqual(cleaned.current.activeFilters, { sort: 'oldest' });
    cleaned.unmount();
  });

  test('tabs expose the matching data and totals', async (t) => {
    const { h } = await setup(t);
    assert.equal(h.current.activeTab, 'active');
    assert.deepEqual(ids(h.current.currentData), [1, 2, 3]);
    assert.equal(h.current.totalForTab, 3);
    actSync(() => h.current.setActiveTab('favorites'));
    assert.deepEqual(ids(h.current.currentData), [2]);
    assert.equal(h.current.totalForTab, 1);
    actSync(() => h.current.setActiveTab('archive'));
    assert.deepEqual(h.current.currentData, []);
    assert.equal(h.current.totalForTab, 0);
    assert.deepEqual(h.current.counts, { active: 3, favorites: 1, archive: 0 });
    h.unmount();
  });

  test('filters are kept per tab', async (t) => {
    const { h } = await setup(t, [
      fresh(1, { tags: ['a'] }),
      fresh(2, { fen: FEN_B, isFavorite: true, tags: ['b'] })
    ]);
    actSync(() => h.current.setActiveFilters({ tag: 'a' }));
    assert.deepEqual(ids(h.current.currentData), [1]);
    actSync(() => h.current.setActiveTab('favorites'));
    assert.deepEqual(h.current.activeFilters, {});
    assert.deepEqual(ids(h.current.currentData), [2]);
    actSync(() => h.current.setActiveFilters({ tag: 'zzz' }));
    assert.deepEqual(ids(h.current.currentData), []);
    actSync(() => h.current.setActiveTab('active'));
    assert.deepEqual(h.current.activeFilters, { tag: 'a' });
    h.unmount();
  });

  test('switching tabs clears the selection', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleSelect(1));
    actSync(() => h.current.handleSelect(3));
    assert.deepEqual([...h.current.selectedIds].sort(), [1, 3]);
    actSync(() => h.current.setActiveTab('favorites'));
    assert.deepEqual([...h.current.selectedIds], []);
    actSync(() => h.current.setActiveTab('active'));
    assert.deepEqual([...h.current.selectedIds], []);
    h.unmount();
  });

  test('loading a position navigates to the matching editor with an encoded hash', async (t) => {
    const { h, navigations } = await setup(t);
    actSync(() => h.current.handleLoad(FEN_A));
    actSync(() => h.current.handleLoad(FAIRY));
    assert.deepEqual(navigations, [
      `/#position=${encodeURIComponent(FEN_A)}`,
      `/fairy-chess#position=${encodeURIComponent(FAIRY)}`
    ]);
    h.unmount();
  });

  test('deleting from the active tab archives; deleting from the archive tab asks first', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleDelete(1));
    assert.deepEqual(ids(h.current.currentData), [2, 3]);
    assert.equal(h.current.showDeleteModal, false);
    actSync(() => h.current.setActiveTab('archive'));
    assert.deepEqual(ids(h.current.currentData), [1]);
    actSync(() => h.current.handleDelete(1));
    assert.equal(h.current.showDeleteModal, true);
    assert.equal(h.current.deleteTargetCount, 1);
    assert.deepEqual(ids(h.current.currentData), [1]);
    actSync(() => h.current.handleConfirmDelete());
    assert.deepEqual(h.current.currentData, []);
    assert.equal(h.current.showDeleteModal, false);
    assert.deepEqual(h.current.counts, { active: 2, favorites: 1, archive: 0 });
    h.unmount();
  });

  test('a bulk delete from the archive removes the selection and deselects it', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleSelect(1));
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleBulkArchive());
    assert.deepEqual([...h.current.selectedIds], []);
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleSelectAll());
    assert.deepEqual([...h.current.selectedIds].sort(), [1, 2]);
    actSync(() => h.current.handleBulkDelete());
    assert.equal(h.current.deleteTargetCount, 2);
    actSync(() => h.current.handleConfirmDelete());
    assert.deepEqual(h.current.currentData, []);
    assert.deepEqual([...h.current.selectedIds], []);
    h.unmount();
  });

  test('bulk archive archives exactly the selection and clears it', async (t) => {
    const { h, back, escape } = await setup(t);
    actSync(() => h.current.handleSelect(3));
    actSync(() => h.current.handleBulkArchive());
    assert.deepEqual(ids(h.current.currentData), [1, 2]);
    assert.deepEqual([...h.current.selectedIds], []);
    escape();
    assert.equal(back.mock.callCount(), 1);
    h.unmount();
  });

  test('bulk favorite favorites a mixed selection and unfavorites a fully favorite one', async (t) => {
    const { h } = await setup(t);
    const favorites = () =>
      h.current.currentData
        .filter((entry) => entry.isFavorite)
        .map(({ id }) => id)
        .sort();
    actSync(() => h.current.handleSelect(1));
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleBulkFavorite());
    assert.deepEqual(favorites(), [1, 2]);
    actSync(() => h.current.handleBulkFavorite());
    assert.deepEqual(favorites(), []);
    h.unmount();
  });

  test('toggling a favorite flips one entry and ignores unknown ids', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleToggleFavorite(1));
    actSync(() => h.current.handleToggleFavorite(2));
    actSync(() => h.current.handleToggleFavorite(99));
    assert.deepEqual(
      h.current.currentData
        .map(({ id, isFavorite }) => [id, isFavorite])
        .sort(),
      [
        [1, true],
        [2, false],
        [3, false]
      ]
    );
    h.unmount();
  });

  test('reactivating returns to the active tab with the entry back in it', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleDelete(1));
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleReactivate(1));
    assert.equal(h.current.activeTab, 'active');
    assert.deepEqual(ids(h.current.currentData), [1, 2, 3]);
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleBulkArchive());
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleSelectAll());
    actSync(() => h.current.handleBulkReactivate());
    assert.equal(h.current.activeTab, 'active');
    assert.deepEqual(ids(h.current.currentData), [1, 2, 3]);
    h.unmount();
  });

  test('the editor opens for active and archived entries, saves metadata and closes', async (t) => {
    const { h } = await setup(t);
    const editing = () => h.current.editingEntry;
    assert.equal(editing(), null);
    actSync(() => h.current.handleEdit(2));
    assert.equal(editing()?.id, 2);
    actSync(() => h.current.handleSaveMeta(2, { title: 'Saved' }));
    assert.equal(editing()?.title, 'Saved');
    actSync(() => h.current.handleDelete(2));
    assert.equal(editing()?.state, 'archived');
    actSync(() => h.current.closeEditor());
    assert.equal(editing(), null);
    actSync(() => h.current.handleEdit(404));
    assert.equal(editing(), null);
    h.unmount();
  });

  test('importing a file adds the positions and shows the active tab', async (t) => {
    const { h } = await setup(t, [fresh(1)]);
    actSync(() => h.current.setActiveTab('favorites'));
    const file = new File(
      [JSON.stringify({ entries: [{ id: 77, fen: FEN_B }] })],
      'in.json'
    );
    await actAsync(() => h.current.handleImportFile(file));
    assert.equal(h.current.activeTab, 'active');
    assert.equal(h.current.statusMessage, 'Imported: 1 position.');
    assert.equal(
      h.current.currentData.some((entry) => entry.fen === FEN_B),
      true
    );
    assert.equal(h.current.currentData.length, 2);
    h.unmount();
  });

  test('exporting uses the visible tab data', async (t) => {
    const { h } = await setup(t);
    const { saved } = downloads();
    actSync(() => h.current.setActiveTab('favorites'));
    actSync(() => h.current.handleExport());
    const payload = JSON.parse((await saved[0]?.blob.text()) ?? '') as {
      entries: { id: number }[];
    };
    assert.deepEqual(
      payload.entries.map(({ id }) => id),
      [2]
    );
    assert.equal(h.current.statusMessage, 'Exported: 1 position.');
    h.unmount();
  });

  test('escape closes the editor, then the modal, then the selection, then leaves the page', async (t) => {
    const { h, back, escape } = await setup(t);
    actSync(() => h.current.handleDelete(2));
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleDelete(2));
    actSync(() => h.current.handleEdit(2));
    assert.equal(h.current.showDeleteModal, true);
    assert.equal(h.current.editingEntry?.id, 2);
    assert.equal(h.current.selectedIds.size, 1);
    escape();
    assert.equal(h.current.editingEntry, null);
    assert.equal(h.current.showDeleteModal, true);
    assert.equal(h.current.selectedIds.size, 1);
    escape();
    assert.equal(h.current.showDeleteModal, false);
    assert.equal(h.current.selectedIds.size, 1);
    escape();
    assert.equal(h.current.selectedIds.size, 0);
    assert.equal(back.mock.callCount(), 0);
    escape();
    assert.equal(back.mock.callCount(), 1);
    h.unmount();
  });
});
