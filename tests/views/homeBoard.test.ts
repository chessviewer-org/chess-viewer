import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';
import { MAX_POSITION_LENGTH } from 'problemist/fairy';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { useHomeBoardState } from '@/modules/editor/hooks/useHomeBoardState';

import { actSync, renderHookWithin } from '@tests/support/dom';
import { restoreStubs, stubProperty } from '@tests/support/globals';
import { OTHER, POPEYE, START } from '@tests/support/pageFixtures';
import {
  browserDocument,
  browserWindow,
  historyCalls,
  location,
  storage
} from '@tests/support/pagesEnv';

describe('home board state', () => {
  afterEach(() => {
    restoreStubs();
    storage.clear();
    location.search = '';
    location.hash = '';
    location.href = 'https://chessviewer.test/';
    historyCalls.length = 0;
  });

  const mount = (variant?: 'standard' | 'fairy') =>
    renderHookWithin(BoardAppearanceProvider, () => useHomeBoardState(variant));

  test('starts from the stored defaults per variant', () => {
    const standard = mount();
    assert.equal(standard.current.fen, START);
    assert.equal(standard.current.boardSize, 4);
    assert.equal(standard.current.pieceStyle, 'cburnett');
    assert.equal(standard.current.exportQuality, 2);
    assert.equal(standard.current.flipped, false);
    standard.unmount();
    const fairy = mount('fairy');
    assert.equal(fairy.current.fen, '8/8/8/8/8/8/8/8 w - - 0 1');
    fairy.unmount();
  });

  test('replaces a stored fairy position with the start position on the standard board', () => {
    storage.setItem('chess-fen', JSON.stringify(POPEYE));
    const h = mount();
    assert.equal(h.current.fen, START);
    h.unmount();
    storage.setItem('fairy-position', JSON.stringify(POPEYE));
    const fairy = mount('fairy');
    assert.equal(fairy.current.fen, POPEYE);
    fairy.unmount();
  });

  test('a blank stored position starts from the default of its variant', () => {
    for (const blank of ['', '  ']) {
      storage.setItem('chess-fen', JSON.stringify(blank));
      storage.setItem('fairy-position', JSON.stringify(blank));
      const standard = mount();
      assert.equal(standard.current.fen, START);
      standard.unmount();
      const fairy = mount('fairy');
      assert.equal(fairy.current.fen, '8/8/8/8/8/8/8/8 w - - 0 1');
      fairy.unmount();
    }
  });

  test('adopts a valid shared fen from the query and strips it from the url', () => {
    location.search = `?fen=${encodeURIComponent(OTHER)}&keep=1`;
    location.href = `https://chessviewer.test/?fen=${encodeURIComponent(OTHER)}&keep=1`;
    const h = mount();
    assert.equal(h.current.fen, OTHER);
    assert.deepEqual(historyCalls, [
      [null, '', 'https://chessviewer.test/?keep=1']
    ]);
    h.unmount();
  });

  test('adopts a fen from the position fragment and clears the hash', () => {
    location.hash = `#position=${encodeURIComponent(OTHER)}`;
    location.href = `https://chessviewer.test/#position=${encodeURIComponent(OTHER)}`;
    const h = mount();
    assert.equal(h.current.fen, OTHER);
    assert.equal(historyCalls[0]?.[2], 'https://chessviewer.test/');
    h.unmount();
  });

  test('ignores an invalid shared fen but still cleans the url', () => {
    location.search = '?fen=garbage';
    location.href = 'https://chessviewer.test/?fen=garbage';
    const h = mount();
    assert.equal(h.current.fen, START);
    assert.equal(historyCalls[0]?.[2], 'https://chessviewer.test/');
    h.unmount();
  });

  test('ignores an oversized shared fen', () => {
    const long = `${START}${' '.repeat(MAX_POSITION_LENGTH)}`;
    location.search = `?fen=${encodeURIComponent(long)}`;
    location.href = `https://chessviewer.test/?fen=${encodeURIComponent(long)}`;
    const h = mount();
    assert.equal(h.current.fen, START);
    h.unmount();
  });

  test('redirects a shared fairy position on the standard board to the fairy page', (t: TestContext) => {
    const replaced: string[] = [];
    t.mock.method(
      location,
      'replace',
      (url: string) => void replaced.push(url)
    );
    location.hash = `#position=${encodeURIComponent(POPEYE)}`;
    const h = mount();
    assert.deepEqual(replaced, [
      `/fairy-chess#position=${encodeURIComponent(POPEYE)}`
    ]);
    assert.equal(h.current.fen, START);
    assert.deepEqual(historyCalls, []);
    h.unmount();
  });

  test('keeps a shared fairy position on the fairy board', () => {
    location.hash = `#position=${encodeURIComponent(POPEYE)}`;
    location.href = `https://chessviewer.test/#position=${encodeURIComponent(POPEYE)}`;
    const h = mount('fairy');
    assert.equal(h.current.fen, POPEYE);
    h.unmount();
  });

  test('sanitises stored square colours when mounting', () => {
    storage.setItem('chess-light-square', JSON.stringify('url(evil)'));
    storage.setItem('chess-dark-square', JSON.stringify('#112233'));
    const h = mount();
    assert.equal(h.current.lightSquare, '#f0d9b5');
    assert.equal(h.current.darkSquare, '#112233');
    h.unmount();
  });

  test('follows colour changes from other tabs and returning visibility', () => {
    const h = mount();
    storage.setItem('chess-dark-square', JSON.stringify('#445566'));
    actSync(() => void browserWindow.dispatchEvent(new Event('storage')));
    assert.equal(h.current.darkSquare, '#445566');
    storage.setItem('chess-light-square', JSON.stringify('#aabbcc'));
    browserDocument.visibilityState = 'hidden';
    actSync(
      () => void browserDocument.dispatchEvent(new Event('visibilitychange'))
    );
    assert.equal(h.current.lightSquare, '#f0d9b5');
    browserDocument.visibilityState = 'visible';
    actSync(
      () => void browserDocument.dispatchEvent(new Event('visibilitychange'))
    );
    assert.equal(h.current.lightSquare, '#aabbcc');
    h.unmount();
  });

  test('stops following colour changes after unmount', () => {
    const h = mount();
    h.unmount();
    const reads: string[] = [];
    stubProperty(storage, 'getItem', (key: string) => {
      reads.push(key);
      return null;
    });
    browserWindow.dispatchEvent(new Event('storage'));
    browserDocument.dispatchEvent(new Event('visibilitychange'));
    assert.deepEqual(reads, []);
  });

  test('each board keeps its own position', () => {
    storage.setItem('chess-fen', JSON.stringify(OTHER));
    storage.setItem('fairy-position', JSON.stringify(POPEYE));
    const standard = mount('standard');
    assert.equal(standard.current.fen, OTHER);
    standard.unmount();
    const fairy = mount('fairy');
    assert.equal(fairy.current.fen, POPEYE);
    fairy.unmount();
  });

  test('a link to a position opened on the same page is followed', () => {
    const h = mount();
    location.hash = `#position=${encodeURIComponent(OTHER)}`;
    location.href = `https://chessviewer.test/${location.hash}`;
    const change = () =>
      actSync(() => void browserWindow.dispatchEvent(new Event('hashchange')));
    change();
    assert.equal(h.current.fen, OTHER);
    assert.equal(historyCalls.length, 1);
    h.unmount();
    change();
    assert.equal(historyCalls.length, 1);
  });

  test('the theme sets both squares and refuses what is not a colour', () => {
    const h = renderHookWithin(BoardAppearanceProvider, () =>
      useBoardAppearance()
    );
    const squares = () => [h.current.lightSquare, h.current.darkSquare];
    actSync(() => h.current.applyTheme('#abcdef', '#123456'));
    assert.deepEqual(squares(), ['#abcdef', '#123456']);
    actSync(() => h.current.applyTheme('red', 'url(evil)'));
    assert.deepEqual(squares(), ['#f0d9b5', '#b58863']);
    h.unmount();
  });

  test('normalises a stored export quality', () => {
    storage.setItem('chess-export-quality', JSON.stringify(99));
    const h = mount();
    assert.equal(h.current.exportQuality, 2);
    h.unmount();
  });
});
