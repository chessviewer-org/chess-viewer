import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';
import { syncStorage } from '@/modules/auth/storage/syncStorage';

import {
  callsTo,
  onSupabase,
  resetSupabase,
  supabaseCalls,
  testUser
} from '@tests/support/fakeSupabase';
import { captureConsole } from '@tests/support/globals';

const TABLE = '/rest/v1/user_data';
const LIMIT = 1_000_000;

const broken = () => ({
  status: 500,
  body: { message: 'boom', code: 'XX000' }
});
const missingTable = () => ({
  status: 404,
  body: { message: 'relation does not exist', code: '42P01' }
});

async function signIn() {
  await supabase.auth.signInWithPassword({
    email: testUser.email!,
    password: 'correct horse'
  });
  supabaseCalls.splice(0);
}

describe('cloud preference storage', () => {
  beforeEach(resetSupabase);
  afterEach(async () => {
    await supabase.auth.signOut();
  });

  test('a signed-out visitor never reaches the server', async () => {
    assert.equal(await syncStorage.get('theme'), null);
    assert.equal(await syncStorage.set('theme', 'dark'), 'skipped');
    await syncStorage.delete('theme');
    assert.deepEqual(supabaseCalls, []);
  });

  test('set stores the value under the signed-in user', async () => {
    onSupabase('POST', TABLE, () => ({ status: 201, body: null }));
    await signIn();
    assert.equal(await syncStorage.set('theme', '"dark"'), 'ok');
    const [call, ...rest] = callsTo('POST', TABLE);
    assert.deepEqual(rest, []);
    const { updated_at: updatedAt, ...row } = call!.body as Record<
      string,
      string
    >;
    assert.deepEqual(row, {
      user_id: testUser.id,
      key: 'theme',
      value: '"dark"'
    });
    assert.equal(new Date(updatedAt!).toISOString(), updatedAt);
    assert.equal(
      new URLSearchParams(call!.search).get('on_conflict'),
      'user_id,key'
    );
  });

  test('a value is refused only above the database limit', async () => {
    onSupabase('POST', TABLE, () => ({ status: 201, body: null }));
    await signIn();
    assert.equal(await syncStorage.set('big', 'x'.repeat(LIMIT)), 'ok');
    assert.equal(
      await syncStorage.set('big', 'x'.repeat(LIMIT + 1)),
      'too-large'
    );
    assert.equal(callsTo('POST', TABLE).length, 1);
  });

  test('a missing table is skipped quietly and other failures are reported', async (t) => {
    const errors = captureConsole(t, 'error');
    await signIn();
    onSupabase('POST', TABLE, missingTable);
    assert.equal(await syncStorage.set('theme', '1'), 'skipped');
    onSupabase('GET', TABLE, missingTable);
    assert.equal(await syncStorage.get('theme'), null);
    onSupabase('DELETE', TABLE, missingTable);
    await syncStorage.delete('theme');
    assert.deepEqual(errors(), []);

    onSupabase('POST', TABLE, broken);
    assert.equal(await syncStorage.set('theme', '1'), 'error');
    onSupabase('GET', TABLE, broken);
    assert.equal(await syncStorage.get('theme'), null);
    onSupabase('DELETE', TABLE, broken);
    await syncStorage.delete('theme');
    assert.deepEqual(
      errors().map((line) => line.split(':')[0]),
      [
        'syncStorage.set failed for key "theme"',
        'syncStorage.get failed for key "theme"',
        'syncStorage.delete failed for key "theme"'
      ]
    );
  });

  test('delete targets only the user and the key', async () => {
    onSupabase('DELETE', TABLE, () => ({ status: 204 }));
    await signIn();
    await syncStorage.delete('theme');
    const [call, ...rest] = callsTo('DELETE', TABLE);
    assert.deepEqual(rest, []);
    assert.deepEqual(Object.fromEntries(new URLSearchParams(call!.search)), {
      user_id: `eq.${testUser.id}`,
      key: 'eq.theme'
    });
  });

  test('a read shared by two callers is not reused after a change', async () => {
    let value = 'old';
    onSupabase('GET', TABLE, () => ({ body: [{ value }] }));
    onSupabase('POST', TABLE, () => ({ status: 201, body: null }));
    onSupabase('DELETE', TABLE, () => ({ body: [] }));
    await signIn();
    const reads = () => callsTo('GET', TABLE).length;
    await Promise.all([syncStorage.get('theme'), syncStorage.get('theme')]);
    assert.equal(reads(), 1);
    for (const change of [
      () => syncStorage.set('theme', 'new'),
      () => syncStorage.delete('theme')
    ]) {
      const before = reads();
      const early = syncStorage.get('theme');
      const changed = change();
      await Promise.resolve();
      value = 'new';
      const late = syncStorage.get('theme');
      await Promise.all([early, changed, late]);
      assert.equal(reads(), before + 2);
    }
  });

  test('a lost connection is reported and never thrown', async (t) => {
    const errors = captureConsole(t, 'error');
    await signIn();
    t.mock.method(supabase, 'from', () => {
      throw new Error('offline');
    });
    await assert.rejects(syncStorage.read('theme'), { message: 'offline' });
    assert.equal(await syncStorage.get('theme'), null);
    assert.equal(await syncStorage.set('theme', 'x'), 'error');
    await syncStorage.delete('theme');
    assert.deepEqual(
      errors().map(
        (line) => /syncStorage\.(\w+) (?:caught|failed)/.exec(line)?.[1]
      ),
      ['get', 'set', 'delete']
    );
  });
});
