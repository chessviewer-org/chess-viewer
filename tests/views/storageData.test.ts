import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { readWorkspaceValue } from '@/lib/platform/workspaceStore';
import {
  bytesForKeys,
  collectStoredValues,
  formatBytes,
  isBackupTooLarge,
  otherStoredBytes,
  parseBackup,
  restoreStoredValues,
  STORAGE_CATEGORIES,
  STORAGE_KEYS
} from '@/views/settings/components/data/storageData';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import { restoreStubs } from '@tests/support/globals';
import { storage } from '@tests/support/pagesEnv';

import '@tests/support/pageFixtures';

describe('storage data', () => {
  afterEach(() => storage.clear());

  test('lists every stored key exactly once', () => {
    assert.equal(STORAGE_KEYS.length, new Set(STORAGE_KEYS).size);
    assert.deepEqual(
      STORAGE_CATEGORIES.map((c) => c.id),
      ['board', 'history', 'themes', 'preferences']
    );
  });

  test('other stored bytes count every key outside the known categories', () => {
    storage.clear();
    storage.setItem('chess-fen', 'known');
    assert.equal(otherStoredBytes(), 0);
    storage.setItem('ab', 'cde');
    storage.setItem('xyz', '');
    assert.equal(otherStoredBytes(), 8);
    storage.clear();
  });

  test('formatBytes switches units at the 1024 boundaries', () => {
    assert.deepEqual(
      [
        0,
        1023,
        1024,
        1536,
        1048575,
        1024000,
        1048576,
        5 * 1048576,
        500 * 1048576
      ].map(formatBytes),
      [
        '0 B',
        '1023 B',
        '1.0 KB',
        '1.5 KB',
        '1024.0 KB',
        '1000.0 KB',
        '1.0 MB',
        '5.0 MB',
        '500.0 MB'
      ]
    );
  });

  test('bytesForKeys counts key and value length of stored keys only', () => {
    storage.setItem('chess-fen', 'abcd');
    storage.setItem('chess-flipped', 'true');
    assert.equal(
      bytesForKeys(['chess-fen', 'chess-flipped', 'absent']),
      9 + 4 + 13 + 4
    );
    assert.equal(bytesForKeys([]), 0);
  });

  test('collectStoredValues returns only known keys that are present', () => {
    storage.setItem('chess-fen', 'x');
    storage.setItem('custom-theme-presets', '[]');
    storage.setItem('unrelated', 'secret');
    assert.deepEqual(collectStoredValues(), {
      'chess-fen': 'x',
      'custom-theme-presets': '[]'
    });
  });

  test('parseBackup accepts only JSON objects', () => {
    assert.deepEqual(parseBackup('{"a":1}'), { a: 1 });
    for (const text of ['', 'nope', '[]', '[1]', '42', '"s"', 'null', '{']) {
      assert.equal(parseBackup(text), null);
    }
  });

  test('restoreStoredValues restores known string values and normalises JSON', () => {
    restoreStoredValues({
      'chess-board-size': ' 6 ',
      'chess-fen': 'rnbqkbnr w',
      'chess-flipped': 'null',
      'custom-theme-presets': '[ 1 , 2 ]'
    });
    assert.deepEqual(collectStoredValues(), {
      'chess-board-size': '6',
      'chess-fen': 'rnbqkbnr w',
      'chess-flipped': 'null',
      'custom-theme-presets': '[1,2]'
    });
  });

  test('restoreStoredValues skips unknown keys, non-strings and oversized values', () => {
    restoreStoredValues({
      'evil-key': 'x',
      'chess-board-size': 6,
      'chess-flipped': { a: 1 },
      'chess-fen': 'x'.repeat(1_000_001),
      'chess-file-name': 'x'.repeat(1_000_000),
      __proto__: { 'chess-piece-style': 'inherited' }
    });
    assert.deepEqual(collectStoredValues(), {
      'chess-file-name': 'x'.repeat(1_000_000)
    });
    assert.equal(storage.getItem('evil-key'), null);
  });

  test('isBackupTooLarge compares against 64 MiB', () => {
    const file = (size: number) => ({ size }) as File;
    assert.equal(isBackupTooLarge(file(64 * 1024 * 1024)), false);
    assert.equal(isBackupTooLarge(file(64 * 1024 * 1024 + 1)), true);
  });

  test('restored values also reach the copy kept on the device', async (t) => {
    installFakeIndexedDb();
    t.after(restoreStubs);
    restoreStoredValues({ 'chess-fen': 'restored' });
    assert.equal(await readWorkspaceValue('chess-fen'), 'restored');
  });
});
