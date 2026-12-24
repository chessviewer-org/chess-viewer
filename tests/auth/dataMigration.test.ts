import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import {
  GUEST_PROFILE_KEY,
  profileService
} from '@/modules/auth/profile/profile';
import { dataMigration } from '@/modules/auth/storage/dataMigration';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import { captureConsole } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const LOCK = 'supabase_migration_complete_u1';

let saved: unknown[][] = [];
let renamed: unknown[][] = [];

function cloud(theme: string | null, displayName: string | null) {
  mock.method(syncStorage, 'read', async () =>
    theme ? { value: theme } : null
  );
  mock.method(syncStorage, 'set', async (...args: unknown[]) => {
    saved.push(args);
    return 'ok' as const;
  });
  mock.method(profileService, 'get', async () =>
    displayName === null ? null : { displayName }
  );
  mock.method(
    profileService,
    'updateDisplayName',
    async (...args: unknown[]) => {
      renamed.push(args);
    }
  );
}

describe('moving guest data into an account', () => {
  beforeEach(() => {
    saved = [];
    renamed = [];
    localStorage.clear();
  });
  afterEach(() => mock.reset());

  test('fills an empty account once', async () => {
    cloud(null, 'User');
    localStorage.setItem('chess-theme', '{"light":"#fff"}');
    localStorage.setItem(GUEST_PROFILE_KEY, '{"displayName":" Rasim "}');
    await dataMigration.migrateToCloud('u1');
    await dataMigration.migrateToCloud('u1');
    assert.deepEqual(saved, [['chess-theme', '{"light":"#fff"}']]);
    assert.deepEqual(renamed, [['u1', 'Rasim']]);
    assert.equal(localStorage.getItem(LOCK), 'true');
  });

  test('a name that could not be written is tried again next time', async (t) => {
    const errors = captureConsole(t, 'error');
    cloud(null, 'User');
    localStorage.setItem(GUEST_PROFILE_KEY, '{"displayName":"Rasim"}');
    mock.method(profileService, 'updateDisplayName', () =>
      Promise.reject(new Error('down'))
    );
    await dataMigration.migrateToCloud('u1');
    assert.equal(localStorage.getItem(LOCK), null);
    assert.equal(errors().length, 1);
    cloud(null, 'User');
    await dataMigration.migrateToCloud('u1');
    assert.deepEqual(renamed, [['u1', 'Rasim']]);
    assert.equal(localStorage.getItem(LOCK), 'true');
  });

  test('never replaces what the account already has', async () => {
    cloud('{"light":"#000"}', 'Anna');
    localStorage.setItem('chess-theme', '{"light":"#fff"}');
    localStorage.setItem(GUEST_PROFILE_KEY, '{"displayName":"Rasim"}');
    await dataMigration.migrateToCloud('u1');
    assert.deepEqual([saved, renamed], [[], []]);
  });

  test('has nothing to do without guest data', async () => {
    cloud(null, 'User');
    for (const guest of [
      null,
      '{}',
      'broken',
      '{"displayName":"  "}',
      '{"displayName":"User"}'
    ]) {
      localStorage.clear();
      if (guest) localStorage.setItem(GUEST_PROFILE_KEY, guest);
      await dataMigration.migrateToCloud('u1');
    }
    assert.deepEqual([saved, renamed], [[], []]);
  });

  test('an unreadable profile or a refused copy is tried again next time', async (t) => {
    const errors = captureConsole(t, 'error');
    cloud(null, null);
    localStorage.setItem(GUEST_PROFILE_KEY, '{"displayName":"Rasim"}');
    await dataMigration.migrateToCloud('u1');
    assert.deepEqual([renamed, localStorage.getItem(LOCK)], [[], null]);
    cloud(null, 'User');
    mock.method(syncStorage, 'set', async () => 'error' as const);
    localStorage.setItem('chess-theme', '{}');
    await dataMigration.migrateToCloud('u1');
    assert.deepEqual([renamed, localStorage.getItem(LOCK)], [[], null]);
    assert.equal(errors().length, 2);
    cloud(null, 'User');
    await dataMigration.migrateToCloud('u1');
    assert.deepEqual(renamed, [['u1', 'Rasim']]);
    assert.equal(localStorage.getItem(LOCK), 'true');
  });

  test('a failure is logged and tried again next time', async (t) => {
    const errors = captureConsole(t, 'error');
    cloud(null, 'User');
    mock.method(syncStorage, 'read', async () => {
      throw new Error('offline');
    });
    localStorage.setItem('chess-theme', '{}');
    await dataMigration.migrateToCloud('u1');
    assert.equal(localStorage.getItem(LOCK), null);
    assert.equal(errors().length, 1);
    assert.match(errors()[0]!, /Failed to migrate local data to cloud:/);
  });
});
