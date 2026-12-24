import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import type { ActiveHistoryEntry } from '@/lib/types';
import {
  accountOwner,
  setAccountOwner
} from '@/modules/auth/core/accountOwner';
import { supabase } from '@/modules/auth/core/Supabase';
import {
  persistHistory,
  subscribeHistoryChanges
} from '@/modules/history/store/historyUtils';
import {
  runCloudSync,
  scheduleCloudSync,
  startCloudSync
} from '@/modules/history/sync/cloudSync';

import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import {
  callsTo,
  onSupabase,
  resetSupabase,
  testUser
} from '@tests/support/fakeSupabase';
import {
  captureConsole,
  nextTask,
  restoreStubs,
  stubProperty
} from '@tests/support/globals';

import '@tests/support/domEnvironment';

const SESSION_KEY = 'sb-chess-viewer-auth-token';
const PULL = '/rest/v1/rpc/pull_history_cards';
const card: ActiveHistoryEntry = {
  id: 7,
  fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  createdAt: 10,
  lastActiveAt: 20,
  source: 'manual',
  isFavorite: false
};

const pulls = () => callsTo('POST', PULL).length;

let syncs: Array<Promise<unknown>> = [];
let lockNames: string[] = [];

const locks = {
  request(name: string, run: () => Promise<unknown>) {
    lockNames.push(name);
    const sync = run();
    syncs.push(sync.catch(() => null));
    return sync;
  }
};

async function sessionStored() {
  const deadline = performance.now() + 5000;
  while (localStorage.getItem(SESSION_KEY) === null) {
    assert.ok(performance.now() < deadline, 'the session was never stored');
    await nextTask();
  }
}

async function quiet() {
  await Promise.all(syncs);
  for (let turn = 0; turn < 60; turn++) await nextTask();
}

async function after(ms: number) {
  mock.timers.tick(ms);
  await quiet();
  return pulls();
}

describe('history sync', () => {
  beforeEach(async () => {
    mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
    syncs = [];
    lockNames = [];
    installFakeIndexedDb();
    stubProperty(navigator, 'locks', locks);
    resetSupabase();
    localStorage.clear();
    onSupabase('POST', PULL, () => ({ body: [] }));
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
    await sessionStored();
  });
  afterEach(async () => {
    await supabase.auth.signOut();
    await quiet();
    mock.timers.reset();
    restoreStubs();
  });

  test('waits a second and a half after the last request', async () => {
    scheduleCloudSync();
    assert.equal(await after(1000), 0);
    scheduleCloudSync();
    assert.equal(await after(1499), 0);
    assert.equal(await after(1), 1);
    assert.equal(await after(10_000), 1);
  });

  test('does nothing while signed out', async () => {
    await supabase.auth.signOut();
    await runCloudSync();
    assert.equal(pulls(), 0);
  });

  test('announces only a sync that changed something', async () => {
    let announced = 0;
    const stop = subscribeHistoryChanges(() => announced++);
    await runCloudSync();
    assert.equal(announced, 0);
    onSupabase('POST', PULL, () => ({
      body:
        pulls() === 2 ? [{ out_card: card, out_version: 1, out_seq: 1 }] : []
    }));
    await runCloudSync();
    assert.equal(announced, 1);
    stop();
  });

  test('announces a single guest card moved into the account', async () => {
    const owner = accountOwner();
    setAccountOwner(null);
    await persistHistory([card]);
    setAccountOwner(owner);
    let announced = 0;
    const stop = subscribeHistoryChanges(() => announced++);
    await runCloudSync();
    stop();
    assert.equal(announced, 1);
  });

  test('a request during a sync shares it and runs once more later', async () => {
    const first = runCloudSync();
    assert.equal(runCloudSync(), first);
    await first;
    assert.equal(pulls(), 1);
    assert.equal(await after(1499), 1);
    assert.equal(await after(1), 2);
    assert.equal(await after(10_000), 2);
  });

  test('an account change during a sync is not an error and retries', async () => {
    const sync = runCloudSync();
    setAccountOwner(null);
    await sync;
    assert.equal(pulls(), 0);
    setAccountOwner(testUser.id);
    assert.equal(await after(1500), 1);
  });

  test('a server failure is logged and the next sync tries again', async (t) => {
    const errors = captureConsole(t, 'error');
    onSupabase('POST', PULL, () => ({
      status: 500,
      body: { message: 'down', code: 'XX000' }
    }));
    await runCloudSync();
    assert.equal(errors().length, 1);
    assert.match(errors()[0]!, /History sync failed:/);
    assert.equal(await after(10_000), 1);
    await runCloudSync();
    assert.equal(pulls(), 2);
  });

  test('takes the lock shared by all tabs, when the browser has one', async () => {
    await runCloudSync();
    assert.deepEqual(lockNames, ['chessviewer-history-sync']);
    stubProperty(navigator, 'locks', undefined);
    await runCloudSync();
    assert.equal(lockNames.length, 1);
    assert.equal(pulls(), 2);
  });

  test('starts once and follows the page and the clock', async (t) => {
    const listen = t.mock.method(window, 'addEventListener');
    startCloudSync();
    startCloudSync();
    assert.deepEqual(
      listen.mock.calls.map(({ arguments: [type] }) => type),
      ['online', 'focus']
    );
    assert.equal(await after(0), 1);
    window.dispatchEvent(new Event('online'));
    assert.equal(await after(0), 2);
    window.dispatchEvent(new Event('focus'));
    assert.equal(await after(0), 3);
    stubProperty(document, 'hidden', true);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(await after(0), 3);
    stubProperty(document, 'hidden', false);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(await after(0), 4);
    assert.equal(await after(299_999), 4);
    mock.timers.tick(1);
    assert.equal(await after(0), 5);
  });

  test('a server without the feature is asked only once', async (t) => {
    const warnings = captureConsole(t, 'warn');
    onSupabase('POST', PULL, () => ({
      status: 404,
      body: { message: 'missing', code: 'PGRST202' }
    }));
    await runCloudSync();
    await runCloudSync();
    assert.equal(pulls(), 1);
    assert.equal(warnings().length, 1);
    assert.match(warnings()[0]!, /not set up on the server yet/);
  });
});
