import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { FENHistoryEmptyState } from '@/views/history/components/FENHistoryEmptyState';
import { FENHistoryGridItem } from '@/views/history/components/FENHistoryGridItem';

import { settle } from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

afterEach(cleanup);

const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';
const button = (name: string) => screen.getByRole('button', { name });

function show(entry: object = {}, props: object = {}) {
  const calls: unknown[] = [];
  const log = (name: string) => (value: unknown) =>
    void calls.push([name, value]);
  render(
    h(FENHistoryGridItem, {
      entry: {
        id: 5,
        fen: FEN,
        createdAt: 1,
        lastActiveAt: Date.now(),
        source: 'manual',
        isFavorite: false,
        ...entry
      },
      selected: false,
      activeTab: 'active',
      lightSquare: '#ffffff',
      darkSquare: '#000000',
      pieceImages: {},
      piecesLoading: false,
      formatDate: (time) => `date ${time}`,
      formatTime: (time) => `time ${time}`,
      handleReactivate: log('reactivate'),
      handleDelete: log('delete'),
      handleLoad: log('load'),
      handleToggleFavorite: log('favorite'),
      handleSelect: log('select'),
      handleEdit: log('edit'),
      ...props
    })
  );
  return calls;
}

describe('a card of the history', () => {
  test('does what its buttons say for its own position', () => {
    const calls = show();
    for (const name of ['Load', 'Add to favorites', 'Archive', 'Edit details'])
      user.click(button(name));
    assert.deepEqual(calls, [
      ['load', FEN],
      ['favorite', 5],
      ['delete', 5],
      ['edit', 5]
    ]);
    const star = () =>
      document
        .querySelector('.favoriteAction')!
        .querySelector('svg')!
        .getAttribute('fill');
    assert.equal(star(), 'none');
    cleanup();
    show({ isFavorite: true });
    assert.equal(
      button('Remove from favorites').getAttribute('aria-pressed'),
      'true'
    );
    assert.equal(star(), 'currentColor');
    cleanup();
    const archived = show({}, { activeTab: 'archive' });
    user.click(button('Reactivate'));
    user.click(button('Delete'));
    assert.deepEqual(archived, [
      ['reactivate', 5],
      ['delete', 5]
    ]);
  });

  test('shows a title, a note and a time only when there is one', () => {
    show();
    const untitled = () => document.querySelector('.titleUntitled') !== null;
    assert.equal(
      document.querySelector('h3')!.textContent,
      'Untitled position'
    );
    assert.equal(untitled(), true);
    assert.equal(document.querySelector('.note') === null, true);
    assert.equal(
      document.querySelector('.timestamp')!.textContent,
      'date 1time 1'
    );
    cleanup();
    show({ title: 'Study', note: 'Idea', createdAt: undefined });
    assert.equal(document.querySelector('h3')!.textContent, 'Study');
    assert.equal(untitled(), false);
    assert.equal(document.querySelector('.note')!.textContent, 'Idea');
    assert.equal(document.querySelector('.timestamp') === null, true);
  });

  test('is a draft until it is starred', () => {
    const draft = (entry: object) => {
      show(entry);
      const found = document.body.textContent.includes('Draft');
      cleanup();
      return found;
    };
    assert.deepEqual(
      [
        draft({}),
        draft({ dragSessionId: 'd' }),
        draft({ dragSessionId: 'd', isFavorite: true })
      ],
      [false, true, false]
    );
  });

  test('copies its position and confirms it', async () => {
    show();
    const copy = button('Copy FEN to clipboard');
    assert.equal(copy.getAttribute('title'), 'Copy FEN');
    user.click(copy);
    await settle();
    assert.equal(clipboard.text, FEN);
    assert.equal(copy.getAttribute('title'), 'Copied');
    assert.equal(document.querySelector('.copiedIcon') !== null, true);
  });
});

test('an empty tab says how it is filled', () => {
  const text = (activeTab: 'active' | 'favorites' | 'archive') => {
    render(h(FENHistoryEmptyState, { activeTab }));
    const shown = document.body.textContent;
    cleanup();
    return shown;
  };
  assert.equal(
    text('active'),
    'No FEN history yetLoad FEN positions to build your history'
  );
  assert.equal(
    text('favorites'),
    'No favorite positions yetStar positions to mark them as favorites'
  );
  assert.equal(
    text('archive'),
    'No archived positions yetPositions older than 90 days are automatically archived'
  );
});
