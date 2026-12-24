import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import {
  MIN_PASSWORD_LENGTH,
  PasswordStrengthMeter
} from '@/views/auth/components/PasswordStrengthMeter';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

import { mainText, PASSWORD } from './authFlowSetup';

afterEach(cleanup);

const button = (name: string) =>
  screen.getAllByRole('button', { name }).at(-1)!;
const field = (label: string) => screen.getByLabelText(label);
const problem = (label: string) => {
  const note = field(label).getAttribute('aria-describedby');
  return note === null ? null : document.getElementById(note)!.textContent;
};

const FORMS = [
  {
    path: '/auth/sign-in',
    method: 'signInWithPassword',
    passwords: ['Password'],
    submit: 'Sign In',
    pending: 'Signing in…'
  },
  {
    path: '/auth/sign-up',
    method: 'signUp',
    passwords: ['Password', 'Confirm Password'],
    submit: 'Create Account',
    pending: 'Creating account…'
  },
  {
    path: '/auth/forgot-password',
    method: 'resetPasswordForEmail',
    passwords: [],
    submit: 'Send reset link',
    pending: 'Sending…'
  }
] as const;

describe('a form that is sent again', () => {
  for (const { path, method, passwords, submit, pending } of FORMS) {
    test(`${path} asks for a real address and then forgets the complaint`, async (t) => {
      const send = t.mock.method(
        supabase.auth,
        method,
        () => new Promise(() => {}) as never
      );
      await visit(path, 'live');
      for (const label of passwords) user.type(field(label), PASSWORD);
      user.type(field('Email'), 'nonsense');
      user.click(button(submit));
      await settle();
      assert.equal(problem('Email'), 'Please enter a valid email address.');
      assert.equal(send.mock.callCount(), 0);
      user.type(field('Email'), 'a@b.test');
      assert.equal(problem('Email'), null);
      user.click(button(submit));
      await waitFor(
        () => screen.queryByRole('button', { name: pending }),
        'the busy button'
      );
      assert.equal(problem('Email'), null);
      assert.equal(send.mock.callCount(), 1);
    });

    test(`${path} is sent without leaving the page`, async () => {
      await visit(path, 'live');
      const submitted = new Event('submit', {
        bubbles: true,
        cancelable: true
      });
      actSync(
        () => void field('Email').closest('form')!.dispatchEvent(submitted)
      );
      assert.equal(submitted.defaultPrevented, true);
    });

    test(`${path} takes back the last failure while it tries again`, async (t) => {
      const answers = [
        { data: {}, error: { message: 'Server is resting' } },
        new Promise(() => {})
      ];
      t.mock.method(
        supabase.auth,
        method,
        () => Promise.resolve(answers.shift()) as never
      );
      await visit(path, 'live');
      for (const label of ['Email', ...passwords])
        user.type(field(label), label === 'Email' ? 'a@b.test' : PASSWORD);
      user.click(button(submit));
      await waitFor(
        () => mainText().includes('Server is resting'),
        'the reason'
      );
      user.click(button(submit));
      await waitFor(
        () => screen.queryByRole('button', { name: pending }),
        'the busy button'
      );
      assert.equal(mainText().includes('Server is resting'), false);
    });
  }
});

describe('a new password', () => {
  const attempt = async (password: string, confirm: string) => {
    user.type(field('Password'), password);
    user.type(field('Confirm Password'), confirm);
    user.click(button('Create Account'));
    await settle();
    return [problem('Password'), problem('Confirm Password')];
  };

  test('has to be there, long enough and typed twice', async (t) => {
    const send = t.mock.method(
      supabase.auth,
      'signUp',
      () => new Promise(() => {}) as never
    );
    await visit('/auth/sign-up', 'live');
    user.type(field('Email'), 'a@b.test');
    assert.deepEqual(await attempt('', ''), ['Password is required.', null]);
    assert.deepEqual(await attempt('Abcde1!', 'Abcde1!'), [
      'Password must be at least 8 characters.',
      null
    ]);
    assert.deepEqual(await attempt('Abcdef1!', 'Abcdef1?'), [
      null,
      'Passwords do not match.'
    ]);
    assert.equal(send.mock.callCount(), 0);
    assert.deepEqual(await attempt('Abcdef1!', 'Abcdef1!'), [null, null]);
    assert.equal(send.mock.callCount(), 1);
  });

  test('is measured from none to all four rules', () => {
    const scale = (value: string) => {
      render(h(PasswordStrengthMeter, { value }));
      const meter = screen.getByRole('meter');
      const range = ['aria-valuemin', 'aria-valuemax', 'aria-valuenow'].map(
        (name) => meter.getAttribute(name)
      );
      const missing = document.querySelector('.missing') !== null;
      cleanup();
      return [...range, missing];
    };
    assert.equal(MIN_PASSWORD_LENGTH, 8);
    assert.deepEqual(scale('a'), ['0', '4', '0', true]);
    assert.deepEqual(scale('Abcdef12'), ['0', '4', '3', true]);
    assert.deepEqual(scale('Abcdef1!'), ['0', '4', '4', false]);
  });
});
