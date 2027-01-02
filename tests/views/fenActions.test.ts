import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';
import { EMPTY_FEN, STARTING_FEN } from 'problemist';
import { validateFENDetailed } from 'problemist/fairy';
import { useState } from 'react';

import { createHistoryEntry } from '@/lib/history/entries';
import type { ActiveHistoryEntry } from '@/lib/types';
import { FenBatchProvider } from '@/modules/editor/fen/FenBatchProvider';
import { useAddToBatch } from '@/modules/editor/fen/hooks/useAddToBatch';
import { useFavoriteFen } from '@/modules/editor/fen/hooks/useFavoriteFen';
import { useFenDraft } from '@/modules/editor/fen/hooks/useFenDraft';

import { actSync, renderHook, renderHookWithin } from '@tests/support/dom';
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
    return renderHookWithin(FenBatchProvider, () =>
      useAddToBatch(fen, handler)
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
  const messages: Array<[string, string]> = [];
  const card = (id: number, fen: string, extra: object = {}) => ({
    ...createHistoryEntry(fen, 'manual'),
    id,
    ...extra
  });
  const mount = (initial: ActiveHistoryEntry[], fen = START) => {
    messages.length = 0;
    return renderHook(
      (p: { fen: string }) => {
        const [cards, setCards] = useState(initial);
        const favorite = useFavoriteFen({
          fen: p.fen,
          cards,
          setCards,
          onNotification: (m, t) => messages.push([m, t])
        });
        return { ...favorite, cards };
      },
      { fen }
    );
  };
  const flags = (cards: ActiveHistoryEntry[]) =>
    cards.map((entry) => [entry.id, entry.isFavorite]);

  test('shows the star of the same position whatever its move counters', () => {
    const h = mount([card(1, START, { isFavorite: true }), card(2, OTHER)]);
    assert.equal(h.current.isFavorite, true);
    h.rerender({ fen: START.replace('0 1', '3 9') });
    assert.equal(h.current.isFavorite, true);
    h.rerender({ fen: OTHER });
    assert.equal(h.current.isFavorite, false);
    h.unmount();
  });

  test('a starred position in the archive or the bin does not count', () => {
    const h = mount([
      card(1, START, { isFavorite: true, state: 'archived', lastActiveAt: 2 }),
      card(2, START, { isFavorite: true, state: 'deleted', lastActiveAt: 1 })
    ]);
    assert.equal(h.current.isFavorite, false);
    actSync(() => h.current.toggleFavorite());
    assert.equal(h.current.isFavorite, true);
    assert.equal(h.current.cards.length, 3);
    actSync(() => h.current.toggleFavorite());
    assert.deepEqual(
      h.current.cards.map((entry) => [
        entry.state ?? 'active',
        entry.isFavorite
      ]),
      [
        ['active', false],
        ['archived', true],
        ['deleted', true]
      ]
    );
    h.unmount();
  });

  test('rejects empty and invalid fens', () => {
    const h = mount([], '  ');
    actSync(() => h.current.toggleFavorite());
    h.rerender({ fen: 'bad' });
    actSync(() => h.current.toggleFavorite());
    assert.deepEqual(messages, [
      ['FEN is empty', 'error'],
      ['Invalid FEN - cannot favorite', 'error']
    ]);
    assert.deepEqual(h.current.cards, []);
    h.unmount();
  });

  test('a new position enters the history starred, trimmed and revised', () => {
    const h = mount([card(1, OTHER)], `  ${START} `);
    actSync(() => h.current.toggleFavorite());
    const added = h.current.cards.find((entry) => entry.id !== 1)!;
    assert.deepEqual(
      [added.fen, added.source, added.isFavorite, h.current.cards.length],
      [START, 'manual', true, 2]
    );
    assert.equal(typeof added.revs?.favorite?.c, 'number');
    assert.equal(h.current.isFavorite, true);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('a known position is starred in place and a draft is kept for good', () => {
    const h = mount([
      card(1, START, { source: 'drag', dragSessionId: 'drag-1' }),
      card(2, OTHER, { isFavorite: true, lastActiveAt: 5 })
    ]);
    actSync(() => h.current.toggleFavorite());
    assert.deepEqual(flags(h.current.cards), [
      [1, true],
      [2, true]
    ]);
    assert.equal('dragSessionId' in h.current.cards[0]!, false);
    actSync(() => h.current.toggleFavorite());
    assert.deepEqual(flags(h.current.cards), [
      [1, false],
      [2, true]
    ]);
    assert.equal(h.current.isFavorite, false);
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

  test('leaving a blank field brings the position of the board back', () => {
    let blurs = 0;
    const { h, changes } = mount(START, () => blurs++);
    for (const blank of ['', ' \n ']) {
      actSync(() => h.current.setDraft(blank));
      assert.equal(h.current.localFen, blank);
      actSync(() => h.current.handleBlur());
      assert.equal(h.current.localFen, START);
    }
    assert.deepEqual(changes, []);
    h.rerender({ fen: OTHER });
    actSync(() => h.current.setDraft(''));
    actSync(() => h.current.handleBlur());
    assert.equal(h.current.localFen, OTHER);
    assert.equal(blurs, 3);
    h.unmount();
  });

  test('leaving a wrong text keeps it for correction and reports it once', () => {
    const { h, changes } = mount(START);
    actSync(() => h.current.setDraft('typing'));
    actSync(() => h.current.handleBlur());
    assert.equal(h.current.localFen, 'typing');
    assert.deepEqual(changes, ['typing']);
    h.unmount();
  });

  test('a cleared wrong paste returns to the last valid position', () => {
    const { h, changes } = mount(START);
    h.rerender({ fen: 'pasted' });
    assert.equal(h.current.localFen, 'pasted');
    actSync(() => h.current.setDraft(''));
    actSync(() => h.current.handleBlur());
    assert.equal(h.current.localFen, START);
    assert.deepEqual(changes, [START]);
    h.unmount();
  });
});
