import assert from 'node:assert/strict';
import { setMaxListeners } from 'node:events';
import { afterEach, before, beforeEach, test } from 'node:test';
import { createElement as h } from 'react';

import { FENHistoryGrid } from '@/views/history/components/FENHistoryGrid';

import { actSync } from '@tests/support/dom';
import { cleanup, render } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal } from '@tests/support/globals';

interface Watcher {
  see: (isIntersecting: boolean) => void;
  margin: string | undefined;
}
const watchers = new Set<Watcher>();

before(() => setMaxListeners(0, window));
beforeEach(() => {
  watchers.clear();
  stubGlobal(
    'IntersectionObserver',
    class {
      readonly watcher: Watcher;
      constructor(
        callback: (entries: { isIntersecting: boolean }[]) => void,
        options?: { rootMargin?: string }
      ) {
        this.watcher = {
          see: (isIntersecting) => callback([{ isIntersecting }]),
          margin: options?.rootMargin
        };
      }
      observe(target: Element) {
        if (target.className !== 'card') watchers.add(this.watcher);
      }
      unobserve() {}
      disconnect() {
        watchers.delete(this.watcher);
      }
    }
  );
});
afterEach(() => {
  cleanup();
  restoreStubs();
});

const noop = () => {};
const grid = (count: number, resetKey = 'all') =>
  h(FENHistoryGrid, {
    data: Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
      createdAt: index,
      lastActiveAt: index,
      source: 'manual' as const,
      isFavorite: false
    })),
    resetKey,
    selectedIds: new Set([2]),
    activeTab: 'active',
    lightSquare: '#ffffff',
    darkSquare: '#000000',
    pieceStyle: 'cburnett',
    formatDate: String,
    formatTime: String,
    handleReactivate: noop,
    handleDelete: noop,
    handleLoad: noop,
    handleToggleFavorite: noop,
    handleSelect: noop,
    handleEdit: noop
  });
const cards = () => document.querySelectorAll('.card').length;
const nearEnd = () => [...watchers].filter(({ margin }) => margin === '600px');
const see = (isIntersecting: boolean) =>
  actSync(() => {
    for (const watcher of nearEnd()) watcher.see(isIntersecting);
  });

test('the history grows by 24 cards near its end until all are drawn', () => {
  render(grid(60));
  assert.equal(cards(), 24);
  see(false);
  assert.equal(cards(), 24);
  see(true);
  assert.equal(cards(), 48);
  see(true);
  assert.equal(cards(), 60);
  assert.deepEqual(nearEnd(), []);
  assert.equal(document.querySelectorAll('.card[data-selected]').length, 1);
});

test('another filter starts from the first page', () => {
  const { rerender } = render(grid(60));
  see(true);
  rerender(grid(60, 'favourites'));
  assert.equal(cards(), 24);
  see(true);
  assert.equal(cards(), 48);
  rerender(grid(60));
  assert.equal(cards(), 24);
});

test('a short history has nothing to wait for', () => {
  render(grid(24));
  assert.equal(cards(), 24);
  assert.deepEqual(nearEnd(), []);
});
