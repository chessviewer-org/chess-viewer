import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import { createElement as h, useLayoutEffect } from 'react';

import { AuthProvider } from '@/modules/auth/core/AuthProvider';
import type { AuthContextValue } from '@/modules/auth/core/context';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { supabase } from '@/modules/auth/core/Supabase';
import {
  GUEST_PROFILE_KEY,
  type Profile,
  profileService
} from '@/modules/auth/profile/profile';
import { dataMigration } from '@/modules/auth/storage/dataMigration';

import { settle } from '@tests/support/appHarness';
import { actAsync, actSync } from '@tests/support/dom';
import { cleanup, render } from '@tests/support/domEnvironment';
import {
  onSupabase,
  resetSupabase,
  testUser
} from '@tests/support/fakeSupabase';
import { captureConsole } from '@tests/support/globals';

let auth: AuthContextValue;
let migrated: string[] = [];

function Reader() {
  const value = useAuth();
  useLayoutEffect(() => {
    auth = value;
  });
  return null;
}

const pause = () => actAsync(() => settle());
const signIn = () =>
  actAsync(async () => {
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
    await settle();
  });
const mount = async (onSignedIn = () => {}) => {
  const view = render(
    h(AuthProvider, { onSignedIn, children: h(Reader, null) })
  );
  assert.equal(auth.isLoading, true);
  assert.equal(auth.isAuthenticated, false);
  await pause();
  return view;
};

function heldProfiles() {
  const answers: Array<(profile: Profile | null) => void> = [];
  mock.method(
    profileService,
    'get',
    () => new Promise((resolve) => answers.push(resolve))
  );
  return answers;
}

beforeEach(() => {
  resetSupabase();
  localStorage.clear();
  migrated = [];
  mock.method(dataMigration, 'migrateToCloud', async (id: string) => {
    migrated.push(id);
  });
});
afterEach(async () => {
  cleanup();
  mock.reset();
  await supabase.auth.signOut();
});

describe('a visitor without an account', () => {
  test('gets the saved local name and can change it', async () => {
    localStorage.setItem(GUEST_PROFILE_KEY, '{"displayName":"Ann"}');
    await mount();
    assert.equal(auth.isLoading, false);
    assert.equal(auth.user, null);
    assert.equal(auth.profile.displayName, 'Ann');
    await actAsync(() => auth.setDisplayName('  Bea '));
    assert.equal(auth.profile.displayName, 'Bea');
    assert.equal(
      localStorage.getItem(GUEST_PROFILE_KEY),
      '{"displayName":"Bea"}'
    );
    await actAsync(() => auth.setDisplayName('  '));
    assert.equal(auth.profile.displayName, 'User');
    assert.deepEqual(migrated, []);
  });
});

describe('what the app does after sign-in', () => {
  test('is told once for each account, never for a visitor', async () => {
    let told = 0;
    await mount(() => {
      told++;
    });
    assert.equal(told, 0);
    await signIn();
    assert.equal(told, 1);
    await actAsync(async () => {
      await supabase.auth.signOut();
    });
    assert.equal(told, 1);
    const answers = heldProfiles();
    await signIn();
    await actAsync(async () => {
      await supabase.auth.signOut();
      answers[0]!({ displayName: 'Ada' });
      await settle();
    });
    assert.equal(told, 1);
  });

  test('may close the page before local data is moved', async () => {
    const view = await mount(() => view.unmount());
    await signIn();
    assert.deepEqual(migrated, []);
  });

  test('may sign out before local data is moved', async () => {
    await mount(() => void supabase.auth.signOut());
    await signIn();
    assert.deepEqual(migrated, []);
    assert.equal(auth.isAuthenticated, false);
  });
});

describe('a signed-in user', () => {
  test('gets the account name and local data is moved once', async () => {
    await mount();
    await signIn();
    assert.equal(auth.isLoading, false);
    assert.equal(auth.isAuthenticated, true);
    assert.equal(auth.user?.id, testUser.id);
    assert.equal(auth.profile.displayName, 'Ada Player');
    assert.deepEqual(migrated, [testUser.id]);
  });

  test('signing out returns to the local name', async () => {
    localStorage.setItem(GUEST_PROFILE_KEY, '{"displayName":"Ann"}');
    await mount();
    await signIn();
    await actAsync(async () => {
      await auth.signOut();
      await settle();
    });
    assert.equal(auth.isAuthenticated, false);
    assert.equal(auth.session, null);
    assert.equal(auth.profile.displayName, 'Ann');
  });

  test('stays loading until the profile has arrived', async () => {
    await mount();
    const answers = heldProfiles();
    await signIn();
    assert.equal(auth.isAuthenticated, true);
    assert.equal(auth.profile.displayName, 'User');
    assert.deepEqual(migrated, []);
    await actAsync(async () => {
      answers[0]!({ displayName: 'Ada' });
      await settle();
    });
    assert.equal(auth.profile.displayName, 'Ada');
    assert.deepEqual(migrated, [testUser.id]);
  });

  test('nothing is moved when the user left before the profile arrived', async () => {
    await mount();
    const answers = heldProfiles();
    await signIn();
    await actAsync(async () => {
      await supabase.auth.signOut();
      answers[0]!({ displayName: 'Ada' });
      await settle();
    });
    assert.equal(auth.profile.displayName, 'User');
    assert.deepEqual(migrated, []);
  });

  test('closing the page stops everything that was under way', async () => {
    const view = await mount();
    const answers = heldProfiles();
    await signIn();
    view.unmount();
    answers[0]!({ displayName: 'Ada' });
    await settle();
    assert.deepEqual(migrated, []);
    await signIn();
    assert.equal(answers.length, 1);
  });

  test('a saved name wins over a slower profile request', async () => {
    await mount();
    await signIn();
    const answers = heldProfiles();
    actSync(() => auth.refreshProfile());
    await actAsync(() => auth.setDisplayName('New name'));
    await actAsync(async () => {
      answers[0]!({ displayName: 'Old name' });
      await settle();
    });
    assert.equal(auth.profile.displayName, 'New name');
    assert.equal(localStorage.getItem(GUEST_PROFILE_KEY), null);
  });

  test('a name the server refuses is not shown as saved', async () => {
    await mount();
    await signIn();
    onSupabase('POST', '/rest/v1/profiles', () => ({
      status: 500,
      body: { message: 'down' }
    }));
    await assert.rejects(
      auth.setDisplayName('Bea'),
      /^Error: The name could not be saved\. Please try again\.$/
    );
    await pause();
    assert.equal(auth.profile.displayName, 'Ada Player');
  });

  test('a failed move of local data is logged', async (t) => {
    const log = captureConsole(t, 'error');
    mock.method(dataMigration, 'migrateToCloud', () =>
      Promise.reject(new Error('down'))
    );
    await mount();
    await signIn();
    assert.equal(log().length, 1);
    assert.match(log()[0]!, /^Cloud migration failed:/);
    assert.equal(auth.isLoading, false);
  });
});
