import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  DEFAULT_PROFILE,
  GUEST_PROFILE_KEY,
  profileService,
  readGuestProfile,
  writeGuestProfile
} from '@/modules/auth/profile/profile';

import { resetBrowser } from '@tests/support/appHarness';
import { cleanup } from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  resetSupabase
} from '@tests/support/fakeSupabase';
import {
  captureConsole,
  restoreStubs,
  stubProperty
} from '@tests/support/globals';

beforeEach(async () => {
  await resetBrowser();
  resetSupabase();
});
afterEach(() => {
  restoreStubs();
  cleanup();
});

describe('guest profile', () => {
  test('reads a stored name and falls back to the default for anything else', () => {
    assert.equal(readGuestProfile(), DEFAULT_PROFILE);
    for (const [raw, name] of [
      ['{"displayName":"A. Composer"}', 'A. Composer'],
      ['{"displayName":42}', 'User'],
      ['{broken', 'User']
    ] as const) {
      localStorage.setItem(GUEST_PROFILE_KEY, raw);
      assert.deepEqual(readGuestProfile(), { displayName: name }, raw);
    }
  });

  test('unavailable storage is reported and never breaks reading or saving', (context) => {
    const errors = captureConsole(context, 'error');
    stubProperty(localStorage, 'getItem', () => {
      throw new Error('blocked');
    });
    stubProperty(localStorage, 'setItem', () => {
      throw new Error('full');
    });
    assert.equal(readGuestProfile(), DEFAULT_PROFILE);
    writeGuestProfile({ displayName: 'Lost' });
    assert.deepEqual(errors(), [
      'Failed to read local guest profile: Error: blocked',
      'Failed to save guest profile to localStorage: Error: full'
    ]);
  });
});

describe('cloud profile', () => {
  test('returns the stored name, or the default when the name is empty', async () => {
    assert.deepEqual(await profileService.get('user-1'), {
      displayName: 'Ada Player'
    });
    onSupabase('GET', '/rest/v1/profiles', () => ({
      body: [{ display_name: null }]
    }));
    assert.deepEqual(await profileService.get('user-1'), DEFAULT_PROFILE);
    assert.equal(callsTo('POST', '/rest/v1/profiles').length, 0);
  });

  test('a missing profile is created with the default name', async () => {
    onSupabase('GET', '/rest/v1/profiles', () => ({ body: [] }));
    assert.deepEqual(await profileService.get('user-2'), DEFAULT_PROFILE);
    assert.deepEqual(callsTo('POST', '/rest/v1/profiles')[0]!.body, {
      user_id: 'user-2',
      display_name: 'User'
    });
  });

  test('a failed read gives no profile and is reported', async (context) => {
    const errors = captureConsole(context, 'error');
    onSupabase('GET', '/rest/v1/profiles', () => ({
      status: 500,
      body: { message: 'down' }
    }));
    assert.equal(await profileService.get('user-3'), null);
    assert.equal(errors().length, 1);
    assert.match(errors()[0]!, /^Failed to fetch user profile:/);
  });

  test('renaming upserts the new name for that user', async () => {
    await profileService.updateDisplayName('user-4', 'Sam Loyd');
    const [call] = callsTo('POST', '/rest/v1/profiles');
    assert.deepEqual(call!.body, {
      user_id: 'user-4',
      display_name: 'Sam Loyd'
    });
    assert.match(call!.search, /on_conflict=user_id/);
  });
});
