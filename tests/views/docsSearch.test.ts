import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  handbookIndex,
  searchHandbook
} from '@/views/docs/utils/searchHandbook';

import { resetBrowser, settle, visit } from '@tests/support/appHarness';
import { cleanup, screen, user } from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

function search() {
  return screen.getByRole('textbox', { name: 'Search documentation' });
}

function results() {
  return [...document.querySelectorAll('[role="search"] li a')].map(
    (link) => link.textContent
  );
}

describe('Handbook search', () => {
  test('lists every topic that mentions all the words', async () => {
    await visit('/docs');
    user.type(search(), 'castling');
    await settle();
    assert.equal(screen.getByRole('status').textContent, 'Matching topics: 5');
    assert.deepEqual(results(), [
      'Board actionsStandard editor',
      'Mirror, rotate, shift and reverse colorsStandard editor',
      'Autosave and duplicatesHistory and favorites',
      'The six FEN fieldsPosition notation',
      'Validation and input limitsPosition notation'
    ]);
    user.type(search(), 'castling mirror');
    await settle();
    assert.equal(screen.getByRole('status').textContent, 'Matching topics: 1');
  });

  test('suggests feature names when nothing matches', async () => {
    await visit('/docs');
    user.type(search(), 'twins dpi');
    await settle();
    assert.deepEqual(results(), []);
    assert.equal(
      screen.getByRole('status').textContent,
      'No matches. Try a feature name such as “castling”, “twins” or “DPI”.'
    );
  });

  test('Escape closes the results and Clear empties the field', async () => {
    await visit('/docs');
    user.type(search(), 'castling');
    await settle();
    user.keyDown(search(), 'Escape');
    await settle();
    assert.equal(screen.queryByRole('status'), null);
    assert.equal(search().value, 'castling');
    user.click(screen.getByRole('button', { name: 'Clear search' }));
    await settle();
    assert.equal(search().value, '');
    assert.equal(document.activeElement, search());
    assert.equal(screen.queryByRole('button', { name: 'Clear search' }), null);
  });

  test('opening a result goes to its chapter and resets the search', async () => {
    await visit('/docs');
    user.type(search(), 'castling mirror');
    await settle();
    user.click(document.querySelector('[role="search"] li a')!);
    await settle();
    assert.equal(location.pathname + location.search, '/docs/editor');
    assert.deepEqual(history.state, { docsTopic: 'position-actions' });
    assert.equal(search().value, '');
    assert.equal(screen.queryByRole('status'), null);
  });
});

describe('Handbook search in other languages', () => {
  const find = (chapters: Parameters<typeof handbookIndex>[0], query: string) =>
    searchHandbook(handbookIndex(chapters), query).map(({ title }) => title);
  const chapter = (title: string) => [
    { id: 'editor', title, intro: '', topics: {} }
  ];

  test('ignores case, accents and the dot of the Turkish i', () => {
    for (const [title, query] of [
      ['Échiquier', 'echiquier'],
      ['İxrac', 'ixrac'],
      ['Sınaq', 'SINAQ'],
      ['Позиция', 'позиция'],
      ['الرقعة', 'الرقعة'],
      ['Übersicht', 'ÜBER']
    ] as const)
      assert.deepEqual(find(chapter(title), query), [title], query);
    assert.deepEqual(find(chapter('Échiquier'), 'pion'), []);
    assert.deepEqual(find(chapter('Échiquier'), ' … '), []);
  });
});
