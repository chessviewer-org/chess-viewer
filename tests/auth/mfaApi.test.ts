import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';

import { supabase } from '@/modules/auth/core/Supabase';
import { mfaApi } from '@/modules/auth/mfa/api';
import {
  getMfaErrorMessage,
  isProjectMfaDisabledError
} from '@/modules/auth/mfa/errors';
import { securityEventsService } from '@/modules/auth/security/securityEvents';

import { GENERIC_MFA_ERROR, mfaBackend } from '@tests/support/appDataFixtures';
import { captureConsole, stubProperty } from '@tests/support/globals';

describe('security events', () => {
  function stubQuery(result: () => Promise<unknown>) {
    const calls: unknown[][] = [];
    const query = {
      select: (...args: unknown[]) => {
        calls.push(['select', ...args]);
        return query;
      },
      order: (...args: unknown[]) => {
        calls.push(['order', ...args]);
        return query;
      },
      returns: () => {
        calls.push(['returns']);
        return query;
      },
      limit: (...args: unknown[]) => {
        calls.push(['limit', ...args]);
        return result();
      }
    };
    stubProperty(supabase, 'from', (table: string) => {
      calls.push(['from', table]);
      return query;
    });
    return calls;
  }

  test('rows are mapped to camel case and the query is newest first with the default limit', async () => {
    const calls = stubQuery(async () => ({
      data: [
        { id: 'e1', event_type: 'login', created_at: '2024-01-02T00:00:00Z' },
        {
          id: 'e2',
          event_type: 'mfa_enabled',
          created_at: '2024-01-01T00:00:00Z'
        }
      ],
      error: null
    }));
    assert.deepEqual(await securityEventsService.recent(), [
      { id: 'e1', eventType: 'login', createdAt: '2024-01-02T00:00:00Z' },
      { id: 'e2', eventType: 'mfa_enabled', createdAt: '2024-01-01T00:00:00Z' }
    ]);
    assert.deepEqual(calls, [
      ['from', 'security_events'],
      ['select', 'id, event_type, created_at'],
      ['order', 'created_at', { ascending: false }],
      ['returns'],
      ['limit', 5]
    ]);
  });

  test('an explicit limit is passed through', async () => {
    const calls = stubQuery(async () => ({ data: [], error: null }));
    assert.deepEqual(await securityEventsService.recent(0), []);
    assert.deepEqual(calls.at(-1), ['limit', 0]);
  });

  test('a missing table or empty data quietly yields no events', async () => {
    stubQuery(async () => ({ data: null, error: { code: '42P01' } }));
    assert.deepEqual(await securityEventsService.recent(), []);
    stubQuery(async () => ({ data: null, error: null }));
    assert.deepEqual(await securityEventsService.recent(), []);
  });

  test('other errors and thrown failures are logged and yield no events', async (t) => {
    const log = captureConsole(t, 'error');
    stubQuery(async () => ({
      data: null,
      error: { code: '500', message: 'bad' }
    }));
    assert.deepEqual(await securityEventsService.recent(), []);
    stubQuery(async () => {
      throw new Error('network');
    });
    assert.deepEqual(await securityEventsService.recent(), []);
    assert.equal(log().length, 2);
  });
});

describe('mfa error mapping', () => {
  const GENERIC =
    'Two-factor authentication (2FA) operation failed. Please try again.';

  test('messages come from errors and error-like objects', () => {
    assert.equal(getMfaErrorMessage(new Error('bad code')), 'bad code');
    assert.equal(getMfaErrorMessage({ message: 'from api' }), 'from api');
  });

  test('anything without a usable message maps to the generic text', () => {
    for (const value of [
      new Error(''),
      { message: '' },
      {},
      null,
      undefined,
      'text',
      42
    ])
      assert.equal(getMfaErrorMessage(value), GENERIC, String(value));
  });

  test('only status 422 marks MFA as disabled for the project', () => {
    assert.equal(isProjectMfaDisabledError({ status: 422 }), true);
    for (const value of [
      { status: 400 },
      { status: '422' },
      {},
      null,
      undefined,
      422,
      'status'
    ])
      assert.equal(isProjectMfaDisabledError(value), false, String(value));
  });
});

describe('mfa api', () => {
  test('enrolment names the factor after the email with a random suffix and returns the totp data', async () => {
    const { calls } = mfaBackend();
    mock.method(Math, 'random', () => 0.5);
    assert.deepEqual(await mfaApi.enroll('a@b.c'), {
      qr_code: 'qr',
      secret: 'S'
    });
    assert.deepEqual(await mfaApi.enroll(undefined), {
      qr_code: 'qr',
      secret: 'S'
    });
    assert.deepEqual(calls, [
      [
        'enroll',
        { factorType: 'totp', issuer: 'ChessViewer', friendlyName: 'a@b.c (i)' }
      ],
      [
        'enroll',
        {
          factorType: 'totp',
          issuer: 'ChessViewer',
          friendlyName: 'ChessViewer Auth (i)'
        }
      ]
    ]);
  });

  test('enrolment errors map to precise messages', async () => {
    mfaBackend();
    const cases: [unknown, string][] = [
      [{ message: 'rate limited', status: 429 }, 'rate limited'],
      [
        { message: 'MFA disabled', status: 422 },
        '2FA setup failed (MFA disabled). Please ensure MFA/TOTP is enabled in your Supabase project settings.'
      ],
      [{ message: 'Email not confirmed', status: 422 }, 'Email not confirmed'],
      [
        { status: 422 },
        `2FA setup failed (${GENERIC_MFA_ERROR}). Please ensure MFA/TOTP is enabled in your Supabase project settings.`
      ],
      [{}, GENERIC_MFA_ERROR]
    ];
    for (const [error, message] of cases) {
      stubProperty(supabase.auth.mfa, 'enroll', () =>
        Promise.resolve({ data: null, error })
      );
      await assert.rejects(mfaApi.enroll('a@b.c'), { message });
    }
  });

  test('enrolment rejects a missing response and non-totp factors', async () => {
    mfaBackend();
    stubProperty(supabase.auth.mfa, 'enroll', () =>
      Promise.resolve({ data: null, error: null })
    );
    await assert.rejects(mfaApi.enroll('a@b.c'), {
      message: 'Failed to start setup.'
    });
    stubProperty(supabase.auth.mfa, 'enroll', () =>
      Promise.resolve({ data: { type: 'phone' }, error: null })
    );
    await assert.rejects(mfaApi.enroll('a@b.c'), {
      message: 'Only TOTP is supported.'
    });
  });

  test('challenge, verify and unenroll surface mapped errors and reject empty challenges', async () => {
    mfaBackend();
    stubProperty(supabase.auth.mfa, 'challenge', () =>
      Promise.resolve({ data: null, error: { message: 'no challenge' } })
    );
    await assert.rejects(mfaApi.challenge('f'), { message: 'no challenge' });
    stubProperty(supabase.auth.mfa, 'challenge', () =>
      Promise.resolve({ data: null, error: null })
    );
    await assert.rejects(mfaApi.challenge('f'), {
      message: 'Failed to create challenge.'
    });
    stubProperty(supabase.auth.mfa, 'verify', () =>
      Promise.resolve({ error: { message: 'wrong code' } })
    );
    await assert.rejects(mfaApi.verify('f', 'c', '1'), {
      message: 'wrong code'
    });
    stubProperty(supabase.auth.mfa, 'unenroll', () =>
      Promise.resolve({ error: {} })
    );
    await assert.rejects(mfaApi.unenroll('f'), { message: GENERIC_MFA_ERROR });
  });

  test('recovery codes default to an empty list', async () => {
    mfaBackend({ rpc: () => Promise.resolve({ data: null }) });
    assert.deepEqual(await mfaApi.generateRecoveryCodes(), []);
    mfaBackend();
    assert.deepEqual(await mfaApi.generateRecoveryCodes(), [
      'code-1',
      'code-2'
    ]);
  });

  test('only a totp factor with the requested status is found', () => {
    const all = [
      { id: 'p', status: 'unverified', factor_type: 'phone' },
      { id: 'v', status: 'verified', factor_type: 'totp' },
      { id: 'u1', status: 'unverified', factor_type: 'totp' },
      { id: 'u2', status: 'unverified', factor_type: 'totp' }
    ];
    assert.equal(mfaApi.findFactorByStatus({ all }, 'unverified')?.id, 'u1');
    assert.equal(mfaApi.findFactorByStatus({ all }, 'verified')?.id, 'v');
    assert.equal(mfaApi.findFactorByStatus({ all }, 'missing'), null);
    assert.equal(mfaApi.findFactorByStatus({}, 'verified'), null);
    assert.equal(mfaApi.findFactorByStatus(null, 'verified'), null);
  });
});
