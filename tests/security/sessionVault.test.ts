import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import { AuthClient } from '@/modules/auth/core/AuthClient';
import { FetchClient } from '@/modules/auth/core/FetchClient';
import { isSealed, seal, unseal } from '@/modules/auth/core/sessionVault';
import { type Session } from '@/modules/auth/core/Supabase';

import {
  type FakeIndexedDb,
  installFakeIndexedDb
} from '@tests/support/fakeIndexedDb';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const STORAGE_KEY = 'sb-chess-viewer-auth-token';
const DATABASE = 'chessviewer-auth';

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function makeSession(id: string): Session {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: `header.${encode({ exp, id })}.signature`,
    refresh_token: `refresh-${id}`,
    token_type: 'bearer',
    expires_in: 3600,
    user: {
      id,
      email: `${id}@example.test`,
      created_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {}
    }
  };
}

type Call = [string, string | null];

let database: FakeIndexedDb;
let storage: Storage;
let clients: AuthClient[] = [];

function openTab() {
  const target = stubGlobal('window', new EventTarget());
  const client = new FetchClient('https://auth.test', 'test-key');
  const auth = new AuthClient(client);
  clients.push(auth);
  const calls: Call[] = [];
  auth.onAuthStateChange((event, session) => {
    calls.push([event, session?.user.id ?? null]);
  });
  const receive = (newValue: string | null) =>
    target.dispatchEvent(
      Object.assign(new Event('storage'), { key: STORAGE_KEY, newValue })
    );
  return { auth, client, calls, receive };
}

async function until(condition: () => boolean) {
  for (let turn = 0; turn < 200 && !condition(); turn++)
    await new Promise((resolve) => setTimeout(resolve, 1));
  assert.equal(condition(), true, 'the expected state was not reached');
}

const stored = () => storage.getItem(STORAGE_KEY);

function signInAs(auth: AuthClient, session: Session) {
  mock.method(
    globalThis,
    'fetch',
    async () => new Response(JSON.stringify(session))
  );
  return auth.signInWithPassword({ email: 'a@example.test', password: 'pw' });
}

async function storeSealed(session: Session): Promise<string> {
  const sealed = await seal(JSON.stringify(session));
  assert.ok(sealed);
  storage.setItem(STORAGE_KEY, sealed);
  return sealed;
}

beforeEach(() => {
  database = installFakeIndexedDb();
  storage = stubGlobal('localStorage', memoryStorage());
  stubGlobal(
    'document',
    Object.assign(new EventTarget(), { visibilityState: 'visible' })
  );
  mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 204 })
  );
});

afterEach(async () => {
  mock.timers.reset();
  for (const client of clients) await client.signOut();
  clients = [];
  mock.restoreAll();
  restoreStubs();
});

describe('session encryption', () => {
  test('sealed text opens again and never repeats its ciphertext', async () => {
    const text = JSON.stringify(makeSession('Ünicode'));
    const first = await seal(text);
    const second = await seal(text);
    assert.notEqual(first, second);
    assert.equal(isSealed(first), true);
    assert.equal(await unseal(first), text);
    assert.equal(await unseal(second), text);
  });

  test('the key cannot be exported from the browser', async () => {
    await seal('text');
    const rows = database.rows(DATABASE, 'keys') as { key: CryptoKey }[];
    assert.equal(rows.length, 1);
    const key = rows[0]?.key as CryptoKey;
    assert.equal(key.extractable, false);
    await assert.rejects(crypto.subtle.exportKey('raw', key), {
      name: 'InvalidAccessError'
    });
  });

  test('tabs that start together agree on one key', async () => {
    const sealed = await Promise.all(['a', 'b', 'c'].map(seal));
    assert.deepStrictEqual(await Promise.all(sealed.map(unseal)), [
      'a',
      'b',
      'c'
    ]);
    assert.equal(database.rows(DATABASE, 'keys').length, 1);
  });

  test('altered ciphertext and a lost key open as nothing', async () => {
    const sealed = JSON.parse((await seal('secret')) ?? '') as {
      iv: string;
      data: string;
    };
    const bytes = Buffer.from(sealed.data, 'base64');
    bytes[0] = (bytes[0] ?? 0) ^ 1;
    const altered = { ...sealed, data: bytes.toString('base64') };
    assert.equal(await unseal(JSON.stringify(altered)), null);
    installFakeIndexedDb();
    assert.equal(await unseal(JSON.stringify(sealed)), null);
  });
});

describe('stored session', () => {
  test('signing in stores no readable token or personal data', async () => {
    const { auth } = openTab();
    const session = makeSession('alice');
    await signInAs(auth, session);
    await until(() => stored() !== null);
    const raw = stored() ?? '';
    for (const secret of [
      session.access_token,
      session.refresh_token,
      'alice@example.test'
    ])
      assert.equal(raw.includes(secret), false);
    assert.deepEqual(JSON.parse((await unseal(raw)) ?? ''), session);
  });

  test('a reload restores the session and announces it exactly once', async () => {
    const session = makeSession('alice');
    const sealed = await storeSealed(session);
    const started = mock.method(globalThis, 'setTimeout');
    const stopped = mock.method(globalThis, 'clearTimeout');
    const { auth, calls } = openTab();
    assert.deepEqual(calls, []);
    assert.deepEqual((await auth.getSession()).data.session, session);
    assert.deepEqual(calls, [['INITIAL_SESSION', 'alice']]);
    assert.equal(stored(), sealed);
    const limit = started.mock.calls.find(
      ({ arguments: [, ms] }) => ms === 3000
    )?.result;
    assert.ok(limit);
    assert.equal(
      stopped.mock.calls.some(({ arguments: [timer] }) => timer === limit),
      true
    );
    const later: string[] = [];
    auth.onAuthStateChange((event) => later.push(event));
    assert.deepEqual(later, ['INITIAL_SESSION']);
  });

  test('a session stored in clear text stays signed in and is encrypted', async () => {
    const session = makeSession('alice');
    storage.setItem(STORAGE_KEY, JSON.stringify(session));
    const { auth, calls } = openTab();
    assert.deepEqual(calls, [['INITIAL_SESSION', 'alice']]);
    await until(() => isSealed(stored()));
    assert.deepEqual(JSON.parse((await unseal(stored())) ?? ''), session);
    assert.deepEqual((await auth.getSession()).data.session, session);
  });

  test('without key storage the session lives in memory only', async () => {
    stubGlobal('indexedDB', undefined);
    const session = makeSession('alice');
    storage.setItem(STORAGE_KEY, JSON.stringify(session));
    const { auth } = openTab();
    await until(() => stored() === null);
    assert.deepEqual(auth.getVerifiedSession(), session);
  });

  test('a session whose key is gone is signed out and removed', async () => {
    await storeSealed(makeSession('alice'));
    installFakeIndexedDb();
    const { auth, calls } = openTab();
    await auth.recovered;
    assert.equal(auth.getVerifiedSession(), null);
    assert.deepEqual(calls, [['INITIAL_SESSION', null]]);
    assert.equal(stored(), null);
  });

  test('storage that never answers cannot block startup or lose the session', async () => {
    const errors = mock.method(console, 'error', () => {});
    const sealed = await storeSealed(makeSession('alice'));
    stubGlobal('indexedDB', { open: () => ({}) });
    mock.timers.enable({ apis: ['setTimeout'] });
    const { auth, calls } = openTab();
    mock.timers.tick(2999);
    await Promise.resolve();
    assert.deepEqual(calls, []);
    mock.timers.tick(1);
    await auth.recovered;
    assert.deepEqual(calls, [['INITIAL_SESSION', null]]);
    assert.equal(stored(), sealed);
    assert.equal(errors.mock.callCount(), 1);
  });

  test('signing out while the session is being encrypted leaves nothing', async () => {
    const { auth } = openTab();
    await signInAs(auth, makeSession('alice'));
    await auth.signOut();
    const writes = mock.method(storage, 'setItem');
    await seal('later');
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(writes.mock.callCount(), 0);
    assert.equal(stored(), null);
  });

  test('a sign-in during recovery wins over the stored session', async () => {
    await storeSealed(makeSession('alice'));
    const { auth } = openTab();
    await signInAs(auth, makeSession('bob'));
    await auth.recovered;
    assert.equal(auth.getVerifiedSession()?.user.id, 'bob');
    await until(() => stored() !== null);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const kept = JSON.parse((await unseal(stored())) ?? '') as Session;
    assert.equal(kept.user.id, 'bob');
  });

  test('an encrypted session from another tab is adopted', async () => {
    const { auth, calls, receive } = openTab();
    receive(await seal(JSON.stringify(makeSession('alice'))));
    await until(() => calls.length === 2);
    assert.deepEqual(calls, [
      ['INITIAL_SESSION', null],
      ['SIGNED_IN', 'alice']
    ]);
    assert.equal(auth.getVerifiedSession()?.user.id, 'alice');
  });

  test('a sign-out in another tab beats the session sent before it', async () => {
    const { auth, calls, receive } = openTab();
    receive(await seal(JSON.stringify(makeSession('alice'))));
    receive(null);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(auth.getVerifiedSession(), null);
    assert.deepEqual(calls, [['INITIAL_SESSION', null]]);
  });
});
