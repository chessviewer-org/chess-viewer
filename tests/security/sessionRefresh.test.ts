import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';

import type { Session } from '@/modules/auth/core/Supabase';

import {
  emitStorage,
  fixture,
  json,
  jwt,
  makeSession,
  STORAGE_KEY
} from '@tests/security/authSessionSetup';
import { captureConsole, nextTask, stubGlobal } from '@tests/support/globals';

const NOW = 1_800_000_000_000;
const MARGIN = 60_000;
const expiringIn = (seconds: number, tag = 'one') =>
  makeSession('u1', { exp: NOW / 1000 + seconds, tag });

function adopted(session: Session, response?: () => Response) {
  const state = fixture(null);
  state.respond(response ?? (() => json(expiringIn(7200, 'new'))));
  emitStorage(state.window, STORAGE_KEY, JSON.stringify(session));
  state.calls.length = 0;
  return state;
}

async function pass(ms: number) {
  mock.timers.tick(ms);
  for (let turn = 0; turn < 5; turn++) await nextTask();
}

const showPage = () => document.dispatchEvent(new Event('visibilitychange'));

describe('automatic session refresh', () => {
  beforeEach(() =>
    mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW })
  );
  afterEach(() => mock.timers.reset());

  test('runs one minute before the token expires', async () => {
    const session = expiringIn(3600);
    const { requests, client, calls } = adopted(session);
    await pass(3_600_000 - MARGIN - 1);
    assert.equal(requests.length, 0);
    await pass(1);
    assert.deepEqual(
      requests.map(({ url, method, body }) => [url, method, body]),
      [
        [
          'https://auth.test/auth/v1/token?grant_type=refresh_token',
          'POST',
          JSON.stringify({ refresh_token: session.refresh_token })
        ]
      ]
    );
    assert.equal(client.getSession()?.refresh_token, 'refresh-u1-new');
    assert.deepEqual(
      calls.map(([event]) => event),
      ['TOKEN_REFRESHED']
    );
    await pass(3_600_000 - 1);
    assert.equal(requests.length, 1);
    await pass(1);
    assert.equal(requests.length, 2);
  });

  test('is scheduled again for a session restored at startup', async () => {
    const state = fixture(null, JSON.stringify(expiringIn(3600)));
    state.respond(() => json(expiringIn(7200, 'new')));
    await pass(3_600_000 - MARGIN - 1);
    assert.equal(state.requests.length, 0);
    await pass(1);
    assert.equal(state.requests.length, 1);
  });

  test('a token that is already late is refreshed at once', async () => {
    const { requests } = adopted(expiringIn(-10));
    await pass(0);
    assert.equal(requests.length, 1);
  });

  test('newer tokens replace the planned refresh', async () => {
    const { requests, window } = adopted(expiringIn(120));
    emitStorage(window, STORAGE_KEY, JSON.stringify(expiringIn(3600, 'two')));
    await pass(MARGIN);
    assert.equal(requests.length, 0);
    await pass(3_600_000 - 2 * MARGIN);
    assert.equal(requests.length, 1);
  });

  test('returning to the page only refreshes a token near its end', async () => {
    const { requests } = adopted(expiringIn(3600));
    showPage();
    await pass(0);
    assert.equal(requests.length, 0);
    await pass(3_600_000 - MARGIN - 1);
    assert.equal(requests.length, 0);
    mock.timers.setTime(NOW + 3_600_000);
    showPage();
    showPage();
    await pass(0);
    assert.equal(requests.length, 1);
  });

  test('a hidden page asks for nothing', async () => {
    const { requests } = adopted(expiringIn(3600));
    mock.timers.reset();
    mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW + 3_600_000 });
    Object.assign(document, { visibilityState: 'hidden' });
    showPage();
    await pass(0);
    assert.equal(requests.length, 0);
  });

  test('a token that cannot be read is reported and left alone', async (t) => {
    const warnings = captureConsole(t, 'warn');
    const { requests } = adopted({
      ...makeSession('u1'),
      access_token: 'unreadable'
    });
    await pass(3_600_000);
    assert.equal(requests.length, 0);
    assert.equal(warnings().length, 1);
    assert.match(warnings()[0]!, /could not decode token/);
  });

  test('a token without an end is never refreshed by the clock', async () => {
    const { requests } = adopted({
      ...makeSession('u1'),
      access_token: jwt({ aal: 'aal1' })
    });
    await pass(3_600_000);
    assert.equal(requests.length, 0);
  });

  test('a token without an end drops the refresh planned before it', async () => {
    const { requests, window } = adopted(expiringIn(3600));
    const endless = {
      ...makeSession('u1'),
      access_token: jwt({ aal: 'aal1' })
    };
    emitStorage(window, STORAGE_KEY, JSON.stringify(endless));
    await pass(7_200_000);
    assert.equal(requests.length, 0);
  });

  test('password recovery stays marked after a refresh', async () => {
    const session = makeSession('u1', {
      exp: NOW / 1000 + 3600,
      recovery: true
    });
    const { client } = adopted(session);
    await pass(3_600_000);
    assert.equal(client.getSession()?.refresh_token, 'refresh-u1-new');
    assert.equal(client.getSession()?.mfa_recovery, true);
  });

  test('an answer for a session that was replaced is ignored', async () => {
    const other = makeSession('u2', { exp: NOW / 1000 + 7200 });
    const state = adopted(expiringIn(120), () => {
      state.client.setSession(other);
      return json(expiringIn(7200, 'new'));
    });
    await pass(MARGIN);
    assert.equal(state.requests.length, 1);
    assert.equal(state.client.getSession(), other);
    assert.deepEqual(state.calls, []);
  });

  for (const status of [429, 500, 503])
    test(`status ${status} is reported and retried in 30 seconds`, async (t) => {
      const warnings = captureConsole(t, 'warn');
      const session = expiringIn(120);
      const { requests, client } = adopted(session, () =>
        json({ message: 'later' }, status)
      );
      await pass(MARGIN);
      assert.equal(requests.length, 1);
      assert.match(warnings()[0]!, /Token refresh postponed/);
      await pass(29_999);
      assert.equal(requests.length, 1);
      await pass(1);
      assert.equal(requests.length, 2);
      assert.deepEqual(client.getSession(), session);
    });

  test('a retry asked for by the user replaces the planned one', async (t) => {
    captureConsole(t, 'warn');
    const { requests } = adopted(expiringIn(120), () => json({}, 503));
    await pass(MARGIN);
    await pass(10_000);
    showPage();
    await pass(0);
    assert.equal(requests.length, 2);
    await pass(20_000);
    assert.equal(requests.length, 2);
    await pass(10_000);
    assert.equal(requests.length, 3);
  });

  for (const [reason, response] of [
    ['a rejected token', () => json({ message: 'revoked' }, 499)],
    ['an answer without a token', () => json({})]
  ] as Array<[string, () => Response]>)
    test(`${reason} signs out and says why`, async (t) => {
      const warnings = captureConsole(t, 'warn');
      const { client, calls } = adopted(expiringIn(120), response);
      await pass(MARGIN);
      assert.equal(client.getSession(), null);
      assert.deepEqual(calls, [['SIGNED_OUT', null]]);
      assert.equal(warnings().length, 1);
      assert.match(warnings()[0]!, /Token refresh failed/);
    });
});

describe('session listeners and stored text', () => {
  test('a listener that throws does not stop the others', async (t) => {
    const errors = captureConsole(t, 'error');
    const { auth, window } = fixture(null);
    const seen: string[] = [];
    auth.onAuthStateChange((event) => {
      if (event !== 'INITIAL_SESSION') throw new Error('broken');
    });
    const { data } = auth.onAuthStateChange((event) => seen.push(event));
    emitStorage(window, STORAGE_KEY, JSON.stringify(makeSession('u1')));
    assert.deepEqual(seen, ['INITIAL_SESSION', 'SIGNED_IN']);
    assert.equal(errors().length, 1);
    assert.match(errors()[0]!, /Auth listener error:/);
    data.subscription.unsubscribe();
    emitStorage(window, STORAGE_KEY, null);
    assert.equal(seen.length, 2);
  });

  test('stored text that is not a session is removed and reported', (t) => {
    const errors = captureConsole(t, 'error');
    const { storage } = fixture(null, '{"access_token":"x"}');
    assert.equal(storage.getItem(STORAGE_KEY), null);
    assert.equal(errors().length, 1);
    assert.match(errors()[0]!, /Failed to parse stored session/);
  });

  test('a lifetime of zero is valid and a one-letter id is an id', () => {
    const stored = { ...makeSession('u'), expires_in: 0 };
    const { client } = fixture(null, JSON.stringify(stored));
    assert.deepEqual(client.getSession(), stored);
  });

  test('signing out removes the stored session', async () => {
    const { auth, storage } = fixture(null, JSON.stringify(makeSession('u1')));
    await nextTask();
    storage.setItem(STORAGE_KEY, 'older');
    await auth.signOut();
    assert.equal(storage.getItem(STORAGE_KEY), null);
  });

  describe('when the key store fails', () => {
    beforeEach(() =>
      stubGlobal('indexedDB', {
        open() {
          throw new Error('blocked');
        }
      })
    );

    test('a new session is reported and not left behind', async (t) => {
      const errors = captureConsole(t, 'error');
      const state = fixture(null);
      state.respond(() => json(makeSession('u1', { tag: 'new' })));
      const late = makeSession('u1', { exp: 1 });
      emitStorage(state.window, STORAGE_KEY, JSON.stringify(late));
      state.storage.setItem(STORAGE_KEY, 'older');
      showPage();
      for (let turn = 0; turn < 5; turn++) await nextTask();
      assert.equal(state.client.getSession()?.refresh_token, 'refresh-u1-new');
      assert.equal(state.storage.getItem(STORAGE_KEY), null);
      assert.equal(errors().length, 1);
      assert.match(errors()[0]!, /Failed to store the encrypted session:/);
    });

    test('a sealed session from another tab signs out and is reported', async (t) => {
      const errors = captureConsole(t, 'error');
      const { window, client, calls } = fixture(makeSession('u1'));
      const sealed = JSON.stringify({ iv: 'AA==', data: 'AA==' });
      emitStorage(window, STORAGE_KEY, sealed);
      await nextTask();
      assert.equal(client.getSession(), null);
      assert.deepEqual(calls, [['SIGNED_OUT', null]]);
      assert.equal(errors().length, 1);
      assert.match(errors()[0]!, /session from another tab:/);
    });
  });
});
