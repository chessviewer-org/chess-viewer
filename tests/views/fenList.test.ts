import assert from 'node:assert/strict';
import { afterEach, describe, test, type TestContext } from 'node:test';

import {
  getFENValidationError,
  MAX_POSITION_LENGTH
} from '@/lib/chess/fenParser';
import { FENBatchProvider } from '@/modules/editor/Fen/FENBatchContext';
import {
  MIN_FEN_SLOTS,
  useFenList
} from '@/views/advancedFen/hooks/useFenList';

import { actAsync, actSync, renderHookWithin } from '@tests/support/dom';
import {
  captureConsole,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';
import { OTHER, START, THIRD } from '@tests/support/pageFixtures';
import { storage } from '@tests/support/pagesEnv';

describe('fen list', () => {
  afterEach(() => {
    restoreStubs();
    storage.clear();
  });

  const seed = (fens: unknown) =>
    storage.setItem('fenBatchList', JSON.stringify(fens));
  const mount = () => renderHookWithin(FENBatchProvider, useFenList);
  const stored = () => storage.getItem('fenBatchList');

  test('pads to three slots and offers one more once every slot is filled', () => {
    let h = mount();
    assert.deepEqual(h.current.fens, ['', '', '']);
    h.unmount();
    seed([START]);
    h = mount();
    assert.deepEqual(h.current.fens, [START, '', '']);
    h.unmount();
    seed([START, OTHER, THIRD]);
    h = mount();
    assert.deepEqual(h.current.fens, [START, OTHER, THIRD, '']);
    assert.equal(MIN_FEN_SLOTS, 3);
    h.unmount();
  });

  test('does not offer an eleventh slot', () => {
    seed(Array.from({ length: 10 }, (_, i) => `x${i}`));
    const h = mount();
    assert.equal(h.current.fens.length, 10);
    h.unmount();
  });

  test('drops non-string stored entries and truncates oversized ones', () => {
    seed([START, 42, null, 'y'.repeat(MAX_POSITION_LENGTH + 50)]);
    const h = mount();
    assert.deepEqual(h.current.batchList.length, 2);
    assert.deepEqual(h.current.fens, [
      START,
      'y'.repeat(MAX_POSITION_LENGTH),
      ''
    ]);
    h.unmount();
  });

  test('separates valid positions from errors by slot', () => {
    seed([START, 'garbage', '  ', OTHER]);
    const h = mount();
    assert.deepEqual(h.current.validFens, [START, OTHER]);
    assert.deepEqual(h.current.fenErrors, {
      1: getFENValidationError('garbage')
    });
    assert.equal(typeof h.current.fenErrors[1], 'string');
    h.unmount();
  });

  test('updateFen replaces an existing slot and appends from an empty one', () => {
    seed([START]);
    const h = mount();
    actSync(() => h.current.updateFen(0, OTHER));
    assert.deepEqual(h.current.batchList, [OTHER]);
    actSync(() => h.current.updateFen(1, `  ${START}  `));
    assert.deepEqual(h.current.batchList, [OTHER, START]);
    actSync(() => h.current.updateFen(5, '   '));
    assert.deepEqual(h.current.batchList, [OTHER, START]);
    actSync(() => h.current.updateFen(0, ''));
    assert.deepEqual(h.current.batchList, ['', START]);
    assert.equal(stored(), JSON.stringify(['', START]));
    h.unmount();
  });

  test('updateFen truncates input to the maximum length', () => {
    seed([START]);
    const h = mount();
    actSync(() => h.current.updateFen(0, 'z'.repeat(MAX_POSITION_LENGTH + 5)));
    assert.deepEqual(h.current.batchList, ['z'.repeat(MAX_POSITION_LENGTH)]);
    h.unmount();
  });

  test('updateFen refuses duplicates, warns, and clears the warning after three seconds', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    seed([START, OTHER]);
    const h = mount();
    actSync(() => h.current.updateFen(1, `${START} `));
    assert.deepEqual(h.current.batchList, [START, OTHER]);
    assert.equal(h.current.duplicateWarning, 1);
    actSync(() => t.mock.timers.tick(2999));
    assert.equal(h.current.duplicateWarning, 1);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.duplicateWarning, null);
    actSync(() => h.current.updateFen(1, OTHER));
    assert.equal(h.current.duplicateWarning, null);
    h.unmount();
  });

  test('updateFen cannot grow the list past ten entries', () => {
    seed(Array.from({ length: 10 }, (_, i) => `x${i}`));
    const h = mount();
    actSync(() => h.current.updateFen(10, START));
    assert.equal(h.current.batchList.length, 10);
    h.unmount();
  });

  test('removeFen ignores out-of-range slots and forgets the favorite of the removed fen', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    seed([START, OTHER]);
    const h = mount();
    actSync(() => h.current.toggleFavorite(START));
    actSync(() => h.current.toggleFavorite(OTHER));
    assert.deepEqual(h.current.favorites, { [START]: true, [OTHER]: true });
    actSync(() => h.current.removeFen(2));
    actSync(() => h.current.removeFen(9));
    assert.deepEqual(h.current.batchList, [START, OTHER]);
    actSync(() => h.current.removeFen(0));
    assert.deepEqual(h.current.batchList, [OTHER]);
    assert.deepEqual(h.current.favorites, { [OTHER]: true });
    actSync(() => t.mock.timers.tick(300));
    assert.equal(
      storage.getItem('advancedFENFavorites'),
      JSON.stringify({ [OTHER]: true })
    );
    h.unmount();
  });

  test('toggleFavorite flips valid fens and ignores invalid ones', () => {
    const h = mount();
    actSync(() => h.current.toggleFavorite('not a fen'));
    assert.deepEqual(h.current.favorites, {});
    actSync(() => h.current.toggleFavorite(START));
    assert.deepEqual(h.current.favorites, { [START]: true });
    actSync(() => h.current.toggleFavorite(START));
    assert.deepEqual(h.current.favorites, { [START]: false });
    h.unmount();
  });

  test('pasteFen trims the clipboard text into the slot and flags it for two seconds', async (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    stubGlobal('navigator', {
      clipboard: { readText: async () => `  ${OTHER}\n` }
    });
    const h = mount();
    await actAsync(() => h.current.pasteFen(0));
    assert.deepEqual(h.current.batchList, [OTHER]);
    assert.equal(h.current.pastedIndex, 0);
    actSync(() => t.mock.timers.tick(1999));
    assert.equal(h.current.pastedIndex, 0);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.pastedIndex, null);
    h.unmount();
  });

  test('pasteFen does nothing for an empty clipboard', async () => {
    stubGlobal('navigator', { clipboard: { readText: async () => '  ' } });
    const h = mount();
    await actAsync(() => h.current.pasteFen(0));
    assert.deepEqual(h.current.batchList, []);
    assert.equal(h.current.pastedIndex, null);
    h.unmount();
  });

  test('pasteFen logs a denied clipboard and leaves the list alone', async (t: TestContext) => {
    const errors = captureConsole(t, 'error');
    stubGlobal('navigator', {
      clipboard: { readText: () => Promise.reject(new Error('denied')) }
    });
    const h = mount();
    await actAsync(() => h.current.pasteFen(0));
    assert.deepEqual(h.current.batchList, []);
    assert.equal(h.current.pastedIndex, null);
    assert.deepEqual(errors(), ['Clipboard read failed Error: denied']);
    h.unmount();
  });
});
