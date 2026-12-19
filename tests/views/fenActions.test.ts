import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';
import { EMPTY_FEN, STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { validateFENDetailed } from '@/lib/chess/fenParser';
import { FENBatchProvider } from '@/modules/editor/Fen/FENBatchContext';
import { useAddToBatch } from '@/modules/editor/Fen/hooks/useAddToBatch';
import { useFavoriteFen } from '@/modules/editor/Fen/hooks/useFavoriteFen';
import { useFenDraft } from '@/modules/editor/Fen/hooks/useFenDraft';

import { actSync, renderHook, renderHookWithin } from '@tests/support/dom';
import { restoreStubs, stubProperty } from '@tests/support/globals';
import { OTHER, START, THIRD } from '@tests/support/pageFixtures';
import { storage } from '@tests/support/pagesEnv';

describe('add to batch', () => {
  afterEach(() => storage.clear());

  const messages: Array<[string, string]> = [];
  const notify = (message: string, type: string) => {
    messages.push([message, type]);
  };

  const mount = (fen: string, handler: typeof notify | undefined = notify) => {
    messages.length = 0;
    return renderHookWithin(FENBatchProvider, () =>
      useAddToBatch(fen, handler as never)
    );
  };

  test('reports an empty fen', () => {
    const h = mount('   ');
    assert.equal(h.current.inBatch, false);
    h.current.toggle();
    assert.deepEqual(messages, [['FEN is empty', 'error']]);
    h.unmount();
  });

  test('an empty fen is not in a batch holding a blank slot', () => {
    storage.setItem('fenBatchList', JSON.stringify(['']));
    const h = mount('   ');
    assert.equal(h.current.inBatch, false);
    h.unmount();
  });

  test('rejects an invalid fen without touching the batch', () => {
    const h = mount('nonsense');
    h.current.toggle();
    assert.deepEqual(messages, [
      ['Invalid FEN - cannot add to batch', 'error']
    ]);
    assert.equal(storage.getItem('fenBatchList'), null);
    assert.equal(h.current.inBatch, false);
    h.unmount();
  });

  test('toggling adds then removes the fen without any notification', () => {
    const h = mount(` ${START} `);
    assert.equal(h.current.inBatch, false);
    actSync(() => h.current.toggle());
    assert.equal(h.current.inBatch, true);
    assert.equal(storage.getItem('fenBatchList'), JSON.stringify([START]));
    actSync(() => h.current.toggle());
    assert.equal(h.current.inBatch, false);
    assert.equal(storage.getItem('fenBatchList'), null);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('toggling a stored fen removes only that entry', () => {
    storage.setItem(
      'fenBatchList',
      JSON.stringify(['first', ` ${START} `, 'last'])
    );
    const h = mount(START);
    assert.equal(h.current.inBatch, true);
    actSync(() => h.current.toggle());
    assert.equal(
      storage.getItem('fenBatchList'),
      JSON.stringify(['first', 'last'])
    );
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('reports the limit when ten fens are already stored', () => {
    storage.setItem(
      'fenBatchList',
      JSON.stringify(Array.from({ length: 10 }, (_, i) => `x${i}`))
    );
    const h = mount(START);
    actSync(() => h.current.toggle());
    assert.deepEqual(messages, [['Maximum limit of 10 FENs reached', 'error']]);
    assert.equal(h.current.inBatch, false);
    h.unmount();
  });

  test('works without a notification handler', () => {
    const h = mount(START);
    actSync(() => h.current.toggle());
    assert.equal(storage.getItem('fenBatchList'), JSON.stringify([START]));
    h.unmount();
  });
});

describe('favorite fen', () => {
  afterEach(() => {
    restoreStubs();
    storage.clear();
  });

  const messages: Array<[string, string]> = [];
  const mount = (fen: string) => {
    messages.length = 0;
    return renderHook(
      (p: { fen: string }) =>
        useFavoriteFen({
          fen: p.fen,
          onNotification: (m, t) => messages.push([m, t])
        }),
      { fen }
    );
  };

  test('reads the favorite flag for the current fen and follows fen changes', () => {
    storage.setItem('favoriteFens', JSON.stringify({ [START]: true }));
    const h = mount(START);
    assert.equal(h.current.isFavorite, true);
    h.rerender({ fen: OTHER });
    assert.equal(h.current.isFavorite, false);
    h.rerender({ fen: START });
    assert.equal(h.current.isFavorite, true);
    h.unmount();
  });

  test('treats corrupt or non-object stored favorites as empty', () => {
    for (const raw of ['{', '"text"', '5', 'null']) {
      storage.setItem('favoriteFens', raw);
      const h = mount(START);
      assert.equal(h.current.isFavorite, false);
      h.unmount();
    }
  });

  test('rejects empty and invalid fens', () => {
    const h = mount(START);
    actSync(() => h.current.toggleFavorite('  '));
    actSync(() => h.current.toggleFavorite('bad'));
    assert.deepEqual(messages, [
      ['FEN is empty', 'error'],
      ['Invalid FEN - cannot favorite', 'error']
    ]);
    assert.equal(storage.getItem('favoriteFens'), null);
    h.unmount();
  });

  test('adds then removes a favorite and persists the trimmed fen', () => {
    const h = mount(START);
    actSync(() => h.current.toggleFavorite(`  ${START} `));
    assert.equal(h.current.isFavorite, true);
    assert.equal(
      storage.getItem('favoriteFens'),
      JSON.stringify({ [START]: true })
    );
    actSync(() => h.current.toggleFavorite(START));
    assert.equal(h.current.isFavorite, false);
    assert.equal(storage.getItem('favoriteFens'), '{}');
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('keeps other favorites when toggling one', () => {
    storage.setItem('favoriteFens', JSON.stringify({ [OTHER]: true }));
    const h = mount(START);
    actSync(() => h.current.toggleFavorite(START));
    assert.equal(
      storage.getItem('favoriteFens'),
      JSON.stringify({ [OTHER]: true, [START]: true })
    );
    h.unmount();
  });

  test('reports a storage failure and keeps the previous state', () => {
    const h = mount(START);
    stubProperty(storage, 'setItem', () => {
      throw new Error('quota');
    });
    actSync(() => h.current.toggleFavorite(START));
    assert.equal(h.current.isFavorite, false);
    assert.deepEqual(messages, [['Failed to update favorites', 'error']]);
    h.unmount();
  });
});

describe('fen draft', () => {
  const mount = (fen: string, onBlur?: () => void) => {
    const changes: string[] = [];
    const h = renderHook(
      (p: { fen: string }) =>
        useFenDraft(p.fen, (f) => changes.push(f), onBlur),
      { fen }
    );
    return { h, changes };
  };

  test('commits valid edits immediately and does not re-emit them after validation', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h, changes } = mount(START);
    actSync(() => h.current.setDraft(`  ${OTHER} `));
    assert.equal(h.current.localFen, `  ${OTHER} `);
    assert.deepEqual(changes, [OTHER]);
    actSync(() => t.mock.timers.tick(300));
    assert.deepEqual(changes, [OTHER]);
    assert.equal(h.current.fenError, null);
    h.unmount();
  });

  test('keeps invalid and blank edits local and reports the error after the debounce', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h, changes } = mount(START);
    actSync(() => h.current.setDraft('8/8 bad'));
    actSync(() => h.current.setDraft('   '));
    assert.deepEqual(changes, []);
    actSync(() => h.current.setDraft('8/8 bad'));
    actSync(() => t.mock.timers.tick(299));
    assert.equal(h.current.fenError, null);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(
      h.current.fenError,
      validateFENDetailed('8/8 bad').errorMessage
    );
    assert.equal(typeof h.current.fenError, 'string');
    actSync(() => h.current.setDraft(''));
    assert.equal(h.current.fenError, null);
    h.unmount();
  });

  test('adopts a new fen from the parent but ignores its own echo', () => {
    const { h } = mount(START);
    actSync(() => h.current.setDraft(`  ${OTHER} `));
    h.rerender({ fen: OTHER });
    assert.equal(h.current.localFen, `  ${OTHER} `);
    h.rerender({ fen: THIRD });
    assert.equal(h.current.localFen, THIRD);
    h.unmount();
  });

  test('a parent update replaces a draft that is still being typed', () => {
    const { h } = mount(START);
    actSync(() => h.current.setDraft('half typed'));
    h.rerender({ fen: OTHER });
    assert.equal(h.current.localFen, OTHER);
    h.unmount();
  });

  test('start position and clear board load their fens and notify the parent', () => {
    const { h, changes } = mount(OTHER);
    actSync(() => h.current.handleStartPosition());
    assert.equal(h.current.localFen, STARTING_FEN);
    actSync(() => h.current.handleClearBoard());
    assert.equal(h.current.localFen, EMPTY_FEN);
    assert.deepEqual(changes, [STARTING_FEN, EMPTY_FEN]);
    h.unmount();
  });

  test('blur commits a differing draft and always calls the blur callback', () => {
    let blurs = 0;
    const { h, changes } = mount(START, () => blurs++);
    actSync(() => h.current.handleBlur());
    assert.deepEqual(changes, []);
    actSync(() => h.current.setDraft('typing'));
    actSync(() => h.current.handleBlur());
    assert.deepEqual(changes, ['typing']);
    assert.equal(blurs, 2);
    h.unmount();
  });

  test('exposes the latest draft through localFenRef', () => {
    const { h } = mount(START);
    actSync(() => h.current.setDraft('abc'));
    assert.equal(h.current.localFenRef.current, 'abc');
    h.unmount();
  });
});
