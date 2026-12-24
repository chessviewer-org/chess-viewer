import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import { PasswordStrengthMeter } from '@/views/auth/components/PasswordStrengthMeter';

import { visit, waitFor } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

import { mainText, PASSWORD } from './authFlowSetup';

afterEach(cleanup);

const button = (name: string) =>
  screen.getAllByRole('button', { name }).at(-1)!;
const field = (label: string) => screen.getByLabelText(label);
const selectedTab = () =>
  [...document.querySelectorAll('[role="tab"]')]
    .filter((tab) => tab.getAttribute('aria-selected') === 'true')
    .map((tab) => tab.textContent);

const FORMS = [
  {
    path: '/auth/sign-in',
    tab: 'Sign In',
    method: 'signInWithPassword',
    fields: ['Email', 'Password'],
    submit: 'Sign In',
    pending: 'Signing in…'
  },
  {
    path: '/auth/sign-up',
    tab: 'Sign Up',
    method: 'signUp',
    fields: ['Email', 'Password', 'Confirm Password'],
    submit: 'Create Account',
    pending: 'Creating account…'
  },
  {
    path: '/auth/forgot-password',
    tab: 'Sign In',
    method: 'resetPasswordForEmail',
    fields: ['Email'],
    submit: 'Send reset link',
    pending: 'Sending…'
  }
] as const;

describe('the account forms', () => {
  for (const form of FORMS)
    test(`${form.path} is sent once and can be tried again after a failure`, async (t) => {
      let fail!: () => void;
      const send = t.mock.method(
        supabase.auth,
        form.method,
        () =>
          new Promise((resolve) => {
            fail = () =>
              resolve({ data: {}, error: { message: 'Server is resting' } });
          }) as never
      );
      await visit(form.path, 'live');
      assert.deepEqual(selectedTab(), [form.tab]);
      for (const label of form.fields)
        user.type(field(label), label === 'Email' ? 'a@b.test' : PASSWORD);
      user.click(button(form.submit));
      const busy = await waitFor(
        () => screen.queryByRole('button', { name: form.pending }),
        'the busy button'
      );
      assert.equal(busy.disabled, true);
      assert.equal(busy.querySelectorAll('.spinner').length, 1);
      user.click(busy);
      fail();
      await waitFor(
        () => mainText().includes('Server is resting'),
        'the reason'
      );
      assert.equal(button(form.submit).disabled, false);
      assert.equal(document.querySelectorAll('.spinner').length, 0);
      assert.equal(send.mock.callCount(), 1);
    });

  test('point at each empty field and forgive it once it is edited', async () => {
    await visit('/auth/sign-in', 'live');
    user.click(button('Sign In'));
    await waitFor(
      () => mainText().includes('Password is required.'),
      'the errors'
    );
    for (const label of ['Email', 'Password']) {
      const input = field(label);
      assert.equal(input.getAttribute('aria-invalid'), 'true');
      const note = input.getAttribute('aria-describedby')!;
      assert.ok(document.getElementById(note)!.textContent);
      user.type(input, 'x');
      assert.equal(input.hasAttribute('aria-invalid'), false);
      assert.equal(document.getElementById(note) === null, true);
    }
    user.type(field('Email'), 'not an address');
    user.click(button('Sign In'));
    await waitFor(
      () => field('Email').getAttribute('aria-invalid') === 'true',
      'the address error'
    );
    assert.equal(field('Password').hasAttribute('aria-invalid'), false);
  });

  test('show a password only while asked to', async () => {
    await visit('/auth/sign-in', 'live');
    const type = () => field('Password').getAttribute('type');
    assert.equal(type(), 'password');
    user.click(button('Show password'));
    assert.equal(type(), 'text');
    user.click(button('Hide password'));
    assert.equal(type(), 'password');
  });
});

test('the strength of a password counts the rules it keeps', () => {
  const measure = (value: string) => {
    render(h(PasswordStrengthMeter, { value }));
    const meter = screen.queryByRole('meter');
    const result = meter && [
      meter.getAttribute('aria-valuenow'),
      meter.querySelectorAll('.barEmpty').length,
      document.body.textContent
    ];
    cleanup();
    return result;
  };
  assert.equal(measure(''), null);
  assert.deepEqual(measure('abc'), [
    '0',
    4,
    'Missing: At least 8 characters · Uppercase letter (A–Z) · Number (0–9) · Special character (!@#…)'
  ]);
  assert.equal(measure('abcdefg')![0], '0');
  assert.deepEqual(measure('abcdefgh')!.slice(0, 2), ['1', 3]);
  assert.match(String(measure('abcdefgh')![2]), /^Weak/);
  assert.match(String(measure('Abcdefgh')![2]), /^Fair/);
  assert.match(String(measure('Abcdefg1')![2]), /^GoodMissing: Special/);
  assert.deepEqual(measure('Abcdef1!'), ['4', 0, 'Strong']);
});
