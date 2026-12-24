import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  useBoardPieceSet,
  usePieceSort
} from '@/modules/appearance/hooks/usePiece';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import {
  captureConsole,
  deferred,
  memoryStorage,
  nextTask,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';

import '@tests/support/appDataFixtures';

describe('piece preferences', () => {
  function setup() {
    const storage = memoryStorage();
    stubGlobal(
      'window',
      Object.assign(new EventTarget(), { localStorage: storage })
    );
    return storage;
  }

  test('piece sets sort by popularity by default and by name on request', () => {
    setup();
    const h = renderHook(() => usePieceSort());
    assert.equal(h.current.pieceSort, 'popular');
    assert.deepEqual(
      h.current.sortedPieceSets.slice(0, 3).map(({ id }) => id),
      ['cburnett', 'merida', 'staunty']
    );
    actSync(() => h.current.setPieceSort('name'));
    assert.deepEqual(
      h.current.sortedPieceSets.slice(0, 3).map(({ id }) => id),
      ['california', 'cardinal', 'cburnett']
    );
    assert.equal(h.current.sortedPieceSets.length, 20);
    h.unmount();
  });

  test('the stored sort preference is restored', () => {
    setup().setItem('cv_piece_sort', '"name"');
    const h = renderHook(() => usePieceSort());
    assert.equal(h.current.pieceSort, 'name');
    h.unmount();
  });

  test('the board piece set defaults to cburnett and selection is stored and synced', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const storage = setup();
    const synced: unknown[][] = [];
    stubProperty(syncStorage, 'get', async () => null);
    stubProperty(syncStorage, 'set', async (...args: unknown[]) => {
      synced.push(args);
    });
    const h = renderHook(() => useBoardPieceSet('account-1'));
    assert.equal(h.current[0], 'cburnett');
    actSync(() => h.current[1]('merida'));
    assert.equal(h.current[0], 'merida');
    assert.deepEqual(synced, [['chess-piece-style', '"merida"']]);
    t.mock.timers.tick(300);
    assert.equal(storage.getItem('chess-piece-style'), '"merida"');
    h.unmount();
  });

  test('selecting an unknown id falls back to the default', () => {
    setup();
    stubProperty(syncStorage, 'get', async () => null);
    stubProperty(syncStorage, 'set', async () => {});
    const h = renderHook(() => useBoardPieceSet('account-1'));
    actSync(() => h.current[1]('merida'));
    for (const hostile of ['../../etc/passwd', '', 'MERIDA', 'constructor'])
      actSync(() => h.current[1](hostile));
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
  });

  test('a synced choice replaces the local one, normalised', async () => {
    setup();
    stubProperty(syncStorage, 'get', async () => ({ value: '"staunty"' }));
    const h = renderHook(() => useBoardPieceSet('account-1'));
    await actAsync(nextTask);
    assert.equal(h.current[0], 'staunty');
    h.unmount();
  });

  test('a stored piece set that is not offered is replaced by the default', () => {
    setup().setItem('chess-piece-style', '"../../evil"');
    stubProperty(syncStorage, 'get', async () => null);
    const h = renderHook(() => useBoardPieceSet('account-1'));
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
  });

  test('a hostile synced value is replaced by the default', async () => {
    const storage = setup();
    storage.setItem('chess-piece-style', '"merida"');
    stubProperty(syncStorage, 'get', async () => ({ value: '"<img src=x>"' }));
    const h = renderHook(() => useBoardPieceSet('account-1'));
    assert.equal(h.current[0], 'merida');
    await actAsync(nextTask);
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
  });

  test('a sync answer that arrives after unmount is ignored', async () => {
    setup();
    const gate = deferred<{ value: string }>();
    stubProperty(syncStorage, 'get', () => gate.promise);
    const h = renderHook(() => useBoardPieceSet('account-1'));
    h.unmount();
    gate.resolve({ value: '"staunty"' });
    await actAsync(nextTask);
    assert.equal(h.current[0], 'cburnett');
  });

  test('a saved choice cannot replace a selection made while it loads', async () => {
    setup();
    const gate = deferred<{ value: string }>();
    stubProperty(syncStorage, 'get', () => gate.promise);
    stubProperty(syncStorage, 'set', async () => 'ok');
    const h = renderHook(() => useBoardPieceSet('account-1'));
    actSync(() => h.current[1]('merida'));
    gate.resolve({ value: '"staunty"' });
    await actAsync(nextTask);
    assert.equal(h.current[0], 'merida');
    h.unmount();
  });

  test('a failing sync write is logged and does not break selection', async (t) => {
    const log = captureConsole(t, 'error');
    setup();
    stubProperty(syncStorage, 'get', async () => null);
    stubProperty(syncStorage, 'set', () => {
      throw new Error('sync down');
    });
    const h = renderHook(() => useBoardPieceSet('account-1'));
    actSync(() => h.current[1]('merida'));
    assert.equal(h.current[0], 'merida');
    assert.equal(log().length, 1);
    h.unmount();
  });

  test('a choice made in another tab is followed until the board closes', async () => {
    setup();
    const gate = deferred<{ value: string }>();
    stubProperty(syncStorage, 'get', () => gate.promise);
    const h = renderHook(() => useBoardPieceSet('account-1'));
    const elsewhere = (key: string | null, newValue: string | null) =>
      actSync(() => {
        window.dispatchEvent(
          Object.assign(new Event('storage'), { key, newValue })
        );
      });
    elsewhere('chess-piece-style', '"merida"');
    assert.equal(h.current[0], 'merida');
    elsewhere('another-key', '"staunty"');
    assert.equal(h.current[0], 'merida');
    gate.resolve({ value: '"staunty"' });
    await actAsync(nextTask);
    assert.equal(h.current[0], 'merida');
    elsewhere(null, null);
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
    elsewhere('chess-piece-style', '"merida"');
    assert.equal(h.current[0], 'cburnett');
  });
});
