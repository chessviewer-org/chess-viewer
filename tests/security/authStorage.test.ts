import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { notFound, pageFor } from '@/app/routes/pages';
import { getRouteSeo } from '@/config/seo/seoRoutes';

import { nextTask } from '@tests/support/globals';

import {
  emitStorage,
  factor,
  fixture,
  FRAGMENT_MODULE,
  type FragmentModule,
  IP_GATE_MODULE,
  type IpGateModule,
  makeSession,
  ROUTES_MODULE,
  type RoutesModule,
  STORAGE_KEY
} from './authSessionSetup';

describe('cross-tab storage events', () => {
  const mine = () => makeSession('mine', { tag: 'mine' });

  test('a different account notifies once with SIGNED_IN and the new session', async () => {
    const state = fixture(mine());
    const incoming = makeSession('theirs', { tag: 'theirs' });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(incoming));
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_IN', incoming]]);
    assert.deepEqual(state.client.getSession(), incoming);
  });

  test('removing the stored session notifies SIGNED_OUT', async () => {
    const state = fixture(mine());
    emitStorage(state.window, STORAGE_KEY, null);
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
    assert.equal(state.client.getSession(), null);
  });

  test('clearing all storage notifies SIGNED_OUT', async () => {
    const state = fixture(mine());
    emitStorage(state.window, null, null);
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
    assert.equal(state.client.getSession(), null);
  });

  test('new tokens for the same account are adopted without any notification', async () => {
    const state = fixture(mine());
    const renewed = makeSession('mine', { tag: 'renewed' });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(renewed));
    await nextTask();
    const { data } = await state.auth.getSession();
    assert.equal(data.session?.access_token, renewed.access_token);
    assert.equal(data.session?.refresh_token, renewed.refresh_token);
    assert.deepEqual(state.calls, []);
  });

  test('a pending session becoming aal2 for the same user notifies SIGNED_IN', async () => {
    const state = fixture(
      makeSession('mine', { factors: [factor('verified')], tag: 'pending' })
    );
    const verified = makeSession('mine', {
      aal: 'aal2',
      factors: [factor('verified')],
      tag: 'verified'
    });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(verified));
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_IN', verified]]);
  });

  test('a verified session dropping to pending for the same user notifies SIGNED_OUT', async () => {
    const state = fixture(
      makeSession('mine', {
        aal: 'aal2',
        factors: [factor('verified')],
        tag: 'verified'
      })
    );
    const pending = makeSession('mine', {
      factors: [factor('verified')],
      tag: 'pending'
    });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(pending));
    await nextTask();
    assert.deepEqual(
      state.calls.map(([event]) => event),
      ['SIGNED_OUT']
    );
  });

  test('an unrelated storage key is ignored while the auth key is still handled', async () => {
    const state = fixture(mine());
    emitStorage(
      state.window,
      'fen-history',
      JSON.stringify(makeSession('theirs'))
    );
    emitStorage(state.window, STORAGE_KEY, null);
    await nextTask();
    assert.deepEqual(state.calls, [['SIGNED_OUT', null]]);
  });

  test('adopting a session from another tab never writes localStorage', async () => {
    const state = fixture(mine());
    const setItem = mock.method(state.storage, 'setItem');
    const removeItem = mock.method(state.storage, 'removeItem');
    const incoming = makeSession('theirs', { tag: 'theirs' });
    emitStorage(state.window, STORAGE_KEY, JSON.stringify(incoming));
    await nextTask();
    assert.deepEqual(state.client.getSession(), incoming);
    emitStorage(state.window, STORAGE_KEY, null);
    await nextTask();
    assert.equal(state.client.getSession(), null);
    assert.equal(setItem.mock.callCount(), 0);
    assert.equal(removeItem.mock.callCount(), 0);
  });
});

describe('recovery fragment', () => {
  const parse = async (hash: string) =>
    ((await import(FRAGMENT_MODULE)) as FragmentModule).parseRecoveryFragment(
      hash
    );
  const valid =
    '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=bearer&type=recovery';

  test('a complete recovery fragment is parsed', async () => {
    assert.deepEqual(await parse(valid), {
      access_token: 'acc',
      refresh_token: 'ref',
      expires_in: 3600,
      token_type: 'bearer'
    });
  });

  const rejected: Array<[string, string]> = [
    ['empty string', ''],
    ['bare hash', '#'],
    [
      'error fragment',
      '#error=access_denied&error_code=otp_expired&error_description=Link+expired'
    ],
    [
      'signup type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=bearer&type=signup'
    ],
    [
      'missing type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=bearer'
    ],
    [
      'missing access token',
      '#refresh_token=ref&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'empty access token',
      '#access_token=&refresh_token=ref&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'missing refresh token',
      '#access_token=acc&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'empty refresh token',
      '#access_token=acc&refresh_token=&expires_in=3600&token_type=bearer&type=recovery'
    ],
    [
      'missing token type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&type=recovery'
    ],
    [
      'empty token type',
      '#access_token=acc&refresh_token=ref&expires_in=3600&token_type=&type=recovery'
    ],
    [
      'missing expiry',
      '#access_token=acc&refresh_token=ref&token_type=bearer&type=recovery'
    ],
    [
      'zero expiry',
      '#access_token=acc&refresh_token=ref&expires_in=0&token_type=bearer&type=recovery'
    ],
    [
      'negative expiry',
      '#access_token=acc&refresh_token=ref&expires_in=-5&token_type=bearer&type=recovery'
    ],
    [
      'fractional expiry',
      '#access_token=acc&refresh_token=ref&expires_in=3600.5&token_type=bearer&type=recovery'
    ],
    [
      'expiry with trailing text',
      '#access_token=acc&refresh_token=ref&expires_in=3600abc&token_type=bearer&type=recovery'
    ],
    [
      'non numeric expiry',
      '#access_token=acc&refresh_token=ref&expires_in=soon&token_type=bearer&type=recovery'
    ]
  ];

  for (const [name, hash] of rejected)
    test(`rejects ${name}`, async () => {
      assert.equal(await parse(hash), null);
    });

  test('the smallest positive expiry is accepted', async () => {
    assert.equal(
      (await parse(valid.replace('expires_in=3600', 'expires_in=1')))
        ?.expires_in,
      1
    );
  });
});

describe('reset password route', () => {
  test('resolves to a real page instead of not found', () => {
    assert.notEqual(pageFor('/auth/reset-password'), notFound);
  });

  test('an unknown auth path still resolves to not found', () => {
    assert.equal(pageFor('/auth/unknown'), notFound);
  });

  test('is described in the SEO table as noindex', () => {
    const seo = getRouteSeo('/auth/reset-password');
    assert.equal(seo.path, '/auth/reset-password');
    assert.equal(seo.noindex, true);
  });

  test('is prerendered', async () => {
    const { PRERENDERED_ROUTES } = (await import(
      ROUTES_MODULE
    )) as RoutesModule;
    assert.equal(PRERENDERED_ROUTES.includes('/auth/reset-password'), true);
  });
});

describe('constant time comparison', () => {
  const equal = async (a: string, b: string) =>
    ((await import(IP_GATE_MODULE)) as IpGateModule).constantTimeEqual(a, b);

  test('equal strings match', async () => {
    assert.equal(await equal('s3cret-value', 's3cret-value'), true);
  });

  test('equal non-ASCII strings match', async () => {
    assert.equal(await equal('şahmat-♞', 'şahmat-♞'), true);
  });

  test('different strings of the same length differ', async () => {
    assert.equal(await equal('s3cret-valuE', 's3cret-value'), false);
  });

  test('a difference only in the first character is detected', async () => {
    assert.equal(await equal('x3cret-value', 's3cret-value'), false);
  });

  test('a prefix does not match the longer string', async () => {
    assert.equal(await equal('s3cret', 's3cret-value'), false);
  });

  test('a longer string does not match its prefix', async () => {
    assert.equal(await equal('s3cret-value', 's3cret'), false);
  });

  test('two empty strings match', async () => {
    assert.equal(await equal('', ''), true);
  });

  test('empty never matches a non-empty string', async () => {
    assert.equal(await equal('', 'a'), false);
    assert.equal(await equal('a', ''), false);
  });
});
