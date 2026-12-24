import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { accountOwner } from '@/modules/auth/core/accountOwner';
import { getAuthErrorMessage, supabase } from '@/modules/auth/core/Supabase';
import { ScanQrCard } from '@/modules/auth/mfa/components/ScanQrCard';
import { useMfa } from '@/modules/auth/mfa/hooks/useMfa';

import { settle } from '@tests/support/appHarness';
import { actAsync, renderHook } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { resetSupabase, testUser } from '@tests/support/fakeSupabase';

beforeEach(resetSupabase);
afterEach(cleanup);

test('the owner of local data follows the signed-in account', async () => {
  assert.equal(accountOwner(), null);
  await supabase.auth.signInWithPassword({
    email: testUser.email!,
    password: 'correct horse'
  });
  assert.equal(accountOwner(), testUser.id);
  await supabase.auth.signOut();
  assert.equal(accountOwner(), null);
});

test('a failed sign-in is explained in the words of the server', () => {
  const fallback = 'Authentication failed. Please try again.';
  assert.deepEqual(
    [
      new Error('Wrong password'),
      { message: 'Too many attempts' },
      { code: 400 },
      null,
      'offline'
    ].map(getAuthErrorMessage),
    ['Wrong password', 'Too many attempts', fallback, fallback, fallback]
  );
});

test('two-factor is not called unavailable before it was checked', async () => {
  const states: boolean[] = [];
  const hook = renderHook(() => {
    states.push(useMfa().isMfaUnavailable);
  });
  assert.equal(states[0], false);
  await actAsync(() => settle());
  hook.unmount();
});

describe('the QR card', () => {
  function open(verifyCode: string, isSubmitting = false) {
    const typed: string[] = [];
    render(
      h(ScanQrCard, {
        totpUri: 'otpauth://totp/test?secret=ABC',
        secret: null,
        verifyCode,
        isSubmitting,
        onCodeChange: (code) => void typed.push(code),
        onVerify: () => {}
      })
    );
    return typed;
  }

  test('shows a square code and takes six digits', () => {
    const typed = open('123456');
    const code = document.querySelector('.qr')!
      .firstChild as unknown as HTMLElement;
    assert.match(
      `${code.style.width} ${code.style.height}`,
      /^200(?:px)? 200(?:px)?$/
    );
    const input = screen.getByRole('textbox', { name: 'Verification Code' });
    assert.equal(input.getAttribute('maxlength'), '6');
    user.type(input, '12 34-5a');
    assert.deepEqual(typed, ['12345']);
    assert.equal(screen.getByRole('button').disabled, false);
  });

  test('waits for the whole code and for the answer', () => {
    open('12345');
    assert.equal(screen.getByRole('button').disabled, true);
    cleanup();
    open('123456', true);
    assert.equal(screen.getByRole('button').disabled, true);
    assert.equal(screen.getByRole('button').textContent, 'Verifying...');
  });
});
