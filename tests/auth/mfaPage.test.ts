import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import { EmailField, PasswordField } from '@/views/auth/components/AuthFields';
import MfaChallengePage from '@/views/auth/MfaChallengePage';
import { markPasswordRecovery } from '@/views/auth/utils/authUtils';

import { settle } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import {
  cleanup,
  render,
  screen,
  user,
  visitPath
} from '@tests/support/domEnvironment';
import { captureConsole } from '@tests/support/globals';

import './authFlowSetup';

const failure = (message: string) => ({ data: null, error: { message } });
const factor = { id: 'phone', status: 'verified', factor_type: 'totp' };

function server(t: TestContext, answers: Record<string, unknown> = {}) {
  const calls: unknown[][] = [];
  const { mfa } = supabase.auth;
  const reply = {
    listFactors: { data: { all: [factor], totp: [factor] }, error: null },
    challenge: { data: { id: 'c1', expires_at: '' }, error: null },
    verify: { data: {}, error: null },
    completeRecovery: undefined,
    ...answers
  };
  for (const name of [
    'listFactors',
    'challenge',
    'verify',
    'completeRecovery'
  ] as const)
    t.mock.method(
      mfa,
      name as never,
      ((...args: unknown[]) => {
        calls.push([name, ...args]);
        return name === 'completeRecovery'
          ? undefined
          : Promise.resolve(reply[name]);
      }) as never
    );
  t.mock.method(
    supabase,
    'rpc' as never,
    ((...args: unknown[]) => {
      calls.push(['rpc', ...args]);
      return Promise.resolve(answers['rpc'] ?? { data: true, error: null });
    }) as never
  );
  return calls;
}

const code = () => document.querySelector<HTMLInputElement>('#mfa-code')!;
const attributes = () =>
  ['inputmode', 'placeholder', 'maxlength', 'autocomplete'].map((name) =>
    code().getAttribute(name)
  );
const submitButton = () =>
  document.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const badge = () =>
  document.querySelector('.badgeIcon')!.getAttribute('class')!.split(' ')[1];
const switchMode = (name: string) =>
  user.click(screen.getByRole('button', { name }));

async function send(text: string) {
  user.type(code(), text);
  user.click(submitButton());
  await actAsync(settle);
  return screen.queryByRole('alert')?.textContent ?? location.pathname;
}

beforeEach(() => {
  visitPath('/auth/mfa');
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe('the second step of signing in', () => {
  test('asks for one kind of code and forgets it when the other is chosen', async (t) => {
    captureConsole(t, 'error');
    server(t, { listFactors: failure('Offline') });
    render(h(MfaChallengePage, null));
    assert.ok(document.activeElement === code());
    assert.deepEqual(attributes(), ['numeric', '000000', '6', 'one-time-code']);
    assert.equal(badge(), 'lucide-shield-alert');
    assert.equal(
      document.querySelector('.challengeText')!.textContent,
      'Enter the 6-digit code from your authenticator app.'
    );
    assert.equal(await send('123456'), 'Offline');
    switchMode('Use a backup code instead');
    assert.equal(code().value, '');
    assert.equal(screen.queryByRole('alert'), null);
    assert.deepEqual(attributes(), [
      'text',
      'A1B2C3D4E5F6A7B8',
      '16',
      'one-time-code'
    ]);
    assert.equal(badge(), 'lucide-key-round');
    assert.equal(
      document.querySelector('.challengeText')!.textContent,
      'Enter one of your 16-character recovery codes.'
    );
  });

  test('sends the trimmed code once and shows that it is working', async (t) => {
    let answer!: (value: unknown) => void;
    const calls = server(t, {
      verify: new Promise((resolve) => (answer = resolve))
    });
    render(h(MfaChallengePage, null));
    const state = () => [
      submitButton().textContent,
      submitButton().disabled,
      document.querySelectorAll('.spinner').length
    ];
    assert.deepEqual(state(), ['Verify & Sign In', false, 0]);
    assert.equal(await send(' 123456 '), '/auth/mfa');
    assert.deepEqual(state(), ['Verifying…', true, 1]);
    assert.equal(screen.queryByRole('alert'), null);
    assert.deepEqual(calls, [
      ['listFactors'],
      ['challenge', { factorId: 'phone' }],
      ['verify', { factorId: 'phone', challengeId: 'c1', code: '123456' }]
    ]);
    answer({ data: {}, error: null });
    await actAsync(settle);
    assert.equal(location.pathname, '/');
    assert.deepEqual(state(), ['Verify & Sign In', false, 0]);
  });

  test('continues a password reset that waits for it', async (t) => {
    const calls = server(t);
    markPasswordRecovery();
    render(h(MfaChallengePage, null));
    switchMode('Use a backup code instead');
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    user.type(code(), ' abcd ');
    document.querySelector('form')!.dispatchEvent(submit);
    await actAsync(settle);
    assert.equal(submit.defaultPrevented, true);
    assert.equal(location.pathname, '/auth/reset-password');
    assert.deepEqual(calls, [
      ['rpc', 'verify_recovery_code', { code: 'ABCD' }],
      ['completeRecovery']
    ]);
  });

  test('says which step failed', async (t) => {
    captureConsole(t, 'error');
    const attempt = async (answers: Record<string, unknown>) => {
      server(t, answers);
      render(h(MfaChallengePage, null));
      const reason = await send('123456');
      cleanup();
      t.mock.restoreAll();
      captureConsole(t, 'error');
      return reason;
    };
    assert.equal(
      await attempt({ challenge: failure('Too many tries') }),
      'Too many tries'
    );
    assert.equal(
      await attempt({
        challenge: {
          then: (_: unknown, fail: (why: string) => void) => fail('x')
        }
      }),
      'Verification failed.'
    );
    assert.equal(
      await attempt({ verify: failure('x') }),
      'Invalid verification code.'
    );
  });

  test('an old reason is gone while the code is tried again', async (t) => {
    captureConsole(t, 'error');
    const replies: unknown[] = [failure('Offline'), new Promise(() => {})];
    server(t);
    t.mock.method(
      supabase.auth.mfa,
      'listFactors' as never,
      (() => Promise.resolve(replies.shift())) as never
    );
    render(h(MfaChallengePage, null));
    assert.equal(await send('123456'), 'Offline');
    assert.equal(submitButton().disabled, false);
    assert.equal(await send('123456'), '/auth/mfa');
    assert.equal(submitButton().disabled, true);
  });

  test('a backup code is refused by an error as well', async (t) => {
    captureConsole(t, 'error');
    const calls = server(t, { rpc: { data: true, error: { message: 'x' } } });
    render(h(MfaChallengePage, null));
    switchMode('Use a backup code instead');
    assert.equal(await send('abcd'), 'Invalid or already used backup code.');
    assert.equal(calls.length, 1);
  });
});

describe('the fields of the account forms', () => {
  const noop = () => {};
  const facts = () => {
    const input = document.querySelector('input')!;
    return [
      'name',
      'type',
      'autocomplete',
      'aria-invalid',
      'aria-describedby'
    ].map((name) => input.getAttribute(name));
  };

  test('work outside a form and name themselves', () => {
    render(h(EmailField, { id: 'mail', value: '', onChange: noop, error: '' }));
    assert.deepEqual(facts(), ['email', 'email', 'email', null, null]);
    cleanup();
    render(
      h(PasswordField, {
        id: 'secret',
        value: '',
        onChange: noop,
        error: 'Too short',
        autoComplete: 'new-password'
      })
    );
    assert.deepEqual(facts(), [
      'password',
      'password',
      'new-password',
      'true',
      'secret-error'
    ]);
    assert.equal(document.querySelector('label')!.textContent, 'Password');
    const eye = () =>
      document.querySelector('svg')!.getAttribute('class')!.split(' ')[1];
    assert.equal(eye(), 'lucide-eye');
    user.click(screen.getByRole('button', { name: 'Show password' }));
    assert.equal(eye(), 'lucide-eye-off');
    assert.equal(
      document.querySelector('#secret-error')!.textContent,
      'Too short'
    );
  });
});
