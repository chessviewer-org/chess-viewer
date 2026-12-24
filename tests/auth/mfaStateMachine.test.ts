import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';
import { useMfa } from '@/modules/auth/mfa/hooks/useMfa';

import {
  type FakeFactor,
  mfaBackend,
  settle
} from '@tests/support/appDataFixtures';
import { actAsync, renderHook } from '@tests/support/dom';
import { captureConsole, stubProperty } from '@tests/support/globals';

describe('mfa state machine', () => {
  const verified: FakeFactor = {
    id: 'v1',
    status: 'verified',
    factor_type: 'totp',
    friendly_name: 'Phone',
    created_at: '2024-01-01'
  };
  const unverified: FakeFactor = {
    id: 'u1',
    status: 'unverified',
    factor_type: 'totp'
  };

  async function mounted(options: Parameters<typeof mfaBackend>[0] = {}) {
    const backend = mfaBackend(options);
    const h = renderHook(() => useMfa());
    assert.equal(h.current.status, 'loading');
    await settle();
    return { h, ...backend };
  }

  test('a signed-out visitor is disabled with no factors', async () => {
    const { h, calls } = await mounted({ session: false });
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(h.current.verifiedFactors, []);
    assert.deepEqual(calls, []);
    h.unmount();
  });

  test('verified factors enable MFA and are mapped with null fallbacks', async () => {
    const { h } = await mounted({
      factors: [
        verified,
        { id: 'v2', status: 'verified', factor_type: 'totp' },
        unverified
      ]
    });
    assert.equal(h.current.status, 'enabled');
    assert.deepEqual(h.current.verifiedFactors, [
      { id: 'v1', friendlyName: 'Phone', createdAt: '2024-01-01' },
      { id: 'v2', friendlyName: null, createdAt: null }
    ]);
    h.unmount();
  });

  test('only unverified factors leave MFA disabled', async () => {
    const { h } = await mounted({ factors: [unverified] });
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(h.current.verifiedFactors, []);
    assert.equal(h.current.isMfaUnavailable, false);
    h.unmount();
  });

  test('a 422 from the project marks MFA unavailable, other errors leave it unknown', async (t) => {
    const log = captureConsole(t, 'error');
    const unavailable = await mounted({ listError: { status: 422 } });
    assert.equal(unavailable.h.current.status, 'disabled');
    assert.equal(unavailable.h.current.isMfaUnavailable, true);
    unavailable.h.unmount();
    const failing = await mounted({ listError: { status: 500 } });
    assert.equal(failing.h.current.status, 'unknown');
    assert.equal(failing.h.current.isMfaUnavailable, false);
    assert.equal(log().length, 1);
    failing.h.unmount();
  });

  test('a thrown lookup is logged and leaves MFA unknown', async (t) => {
    const log = captureConsole(t, 'error');
    mfaBackend();
    stubProperty(supabase.auth, 'getSession', () =>
      Promise.reject(new Error('offline'))
    );
    const h = renderHook(() => useMfa());
    await settle();
    assert.equal(h.current.status, 'unknown');
    assert.equal(log().length, 1);
    h.unmount();
  });

  test('a later failed lookup forgets the factors and a good one restores them', async (t) => {
    const log = captureConsole(t, 'error');
    const { h } = await mounted({ factors: [verified] });
    const known = [...h.current.verifiedFactors];
    assert.equal(known.length, 1);
    const listed = supabase.auth.mfa.listFactors;
    stubProperty(supabase.auth.mfa, 'listFactors', () =>
      Promise.resolve({ data: null, error: null })
    );
    await actAsync(async () => void (await h.current.refreshStatus()));
    assert.equal(h.current.status, 'unknown');
    assert.deepEqual(h.current.verifiedFactors, []);
    assert.equal(log().length, 1);
    stubProperty(supabase.auth.mfa, 'listFactors', listed);
    await actAsync(async () => void (await h.current.refreshStatus()));
    assert.equal(h.current.status, 'enabled');
    assert.deepEqual(h.current.verifiedFactors, known);
    h.unmount();
  });

  test('enrolment needs a signed-in user', async () => {
    const { h } = await mounted();
    stubProperty(supabase.auth, 'getUser', () =>
      Promise.resolve({ data: { user: null } })
    );
    await assert.rejects(h.current.startEnrollment(), {
      message: 'Please sign in.'
    });
    h.unmount();
  });

  test('enrolment discards stale unverified totp factors and keeps verified ones', async () => {
    const { h, calls, state } = await mounted({
      factors: [
        verified,
        unverified,
        { id: 'u2', status: 'unverified', factor_type: 'totp' },
        { id: 'ph', status: 'unverified', factor_type: 'phone' }
      ]
    });
    mock.method(Math, 'random', () => 0.5);
    calls.length = 0;
    const totp = await h.current.startEnrollment();
    assert.deepEqual(totp, { qr_code: 'qr', secret: 'S' });
    assert.deepEqual(
      calls.filter(([name]) => name === 'unenroll'),
      [
        ['unenroll', 'u1'],
        ['unenroll', 'u2']
      ]
    );
    assert.deepEqual(
      state.factors.map(({ id }) => id),
      ['v1', 'ph', 'new']
    );
    h.unmount();
  });

  test('malformed codes are rejected before any request', async () => {
    const { h, calls } = await mounted({ factors: [unverified] });
    calls.length = 0;
    for (const code of [
      '',
      '12345',
      '1234567',
      '12345a',
      ' 123456',
      '123456 ',
      '123\n456',
      '١٢٣٤٥٦'
    ])
      await assert.rejects(
        h.current.verifyAndEnable(code),
        { message: 'Code must be 6 digits.' },
        JSON.stringify(code)
      );
    assert.deepEqual(calls, []);
    h.unmount();
  });

  test('verifying without a pending setup says to start over', async () => {
    const { h } = await mounted({ factors: [verified] });
    await assert.rejects(h.current.verifyAndEnable('123456'), {
      message: 'No active 2FA setup found. Please start over.'
    });
    h.unmount();
  });

  test('a wrong code keeps MFA off and a retry with the right code enables it with recovery codes', async () => {
    const { h, calls } = await mounted({ factors: [unverified] });
    calls.length = 0;
    await assert.rejects(h.current.verifyAndEnable('000000'), {
      message: 'Invalid TOTP code'
    });
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(
      calls.filter(([name]) => name === 'rpc'),
      []
    );
    let codes: string[] = [];
    await actAsync(async () => {
      codes = await h.current.verifyAndEnable('123456');
    });
    assert.deepEqual(codes, ['code-1', 'code-2']);
    assert.equal(h.current.status, 'enabled');
    assert.deepEqual(
      h.current.verifiedFactors.map(({ id }) => id),
      ['u1']
    );
    assert.deepEqual(
      calls.filter(([name]) => name === 'challenge' || name === 'verify'),
      [
        ['challenge', 'u1'],
        [
          'verify',
          { factorId: 'u1', challengeId: 'challenge-u1', code: '000000' }
        ],
        ['challenge', 'u1'],
        [
          'verify',
          { factorId: 'u1', challengeId: 'challenge-u1', code: '123456' }
        ]
      ]
    );
    h.unmount();
  });

  test('a recovery code failure is logged but MFA is still enabled', async (t) => {
    const log = captureConsole(t, 'error');
    const { h } = await mounted({
      factors: [unverified],
      rpc: () => Promise.reject(new Error('rpc down'))
    });
    let codes: string[] = ['sentinel'];
    await actAsync(async () => {
      codes = await h.current.verifyAndEnable('123456');
    });
    assert.deepEqual(codes, []);
    assert.equal(h.current.status, 'enabled');
    assert.equal(log().length, 1);
    h.unmount();
  });

  test('disabling removes every verified factor and refreshes to disabled', async () => {
    const { h, calls } = await mounted({
      factors: [verified, { id: 'v2', status: 'verified', factor_type: 'totp' }]
    });
    calls.length = 0;
    await actAsync(h.current.disableMfa);
    assert.deepEqual(
      calls.filter(([name]) => name === 'unenroll'),
      [
        ['unenroll', 'v1'],
        ['unenroll', 'v2']
      ]
    );
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(h.current.verifiedFactors, []);
    h.unmount();
  });

  test('disabling before the factors are known looks them up first', async () => {
    const { h, calls, state } = await mounted({ factors: [] });
    state.factors = [verified];
    calls.length = 0;
    await actAsync(h.current.disableMfa);
    assert.deepEqual(
      calls.filter(([name]) => name === 'unenroll'),
      [['unenroll', 'v1']]
    );
    assert.equal(h.current.status, 'disabled');
    h.unmount();
  });

  test('a failed unenroll rejects and leaves the enabled state untouched', async () => {
    const { h } = await mounted({ factors: [verified] });
    stubProperty(supabase.auth.mfa, 'unenroll', () =>
      Promise.resolve({ error: { message: 'cannot remove' } })
    );
    await actAsync(async () => {
      await assert.rejects(h.current.disableMfa(), {
        message: 'cannot remove'
      });
    });
    assert.equal(h.current.status, 'enabled');
    assert.equal(h.current.verifiedFactors.length, 1);
    h.unmount();
  });
});
