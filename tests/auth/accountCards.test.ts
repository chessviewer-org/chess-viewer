import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import { AccountDetails } from '@/views/settings/components/account/AccountInfo';
import { EmailCard } from '@/views/settings/components/account/EmailCard';
import { IdentityHeader } from '@/views/settings/components/account/IdentityHeader';

import { settle, visit, waitFor } from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { callsTo, signedIn, testUser } from '@tests/support/fakeSupabase';

import './authFlowSetup';

afterEach(cleanup);

const button = (name: string) => screen.getByRole('button', { name });
const deferred = () => {
  let resolve!: (value: unknown) => void;
  const promise = new Promise((done) => (resolve = done));
  return { promise, resolve };
};

describe('deleting the account', () => {
  const open = async () => {
    user.click(button('Delete Account'));
    await waitFor(() => screen.queryByRole('dialog'), 'the dialog');
  };
  const start = async () => {
    await visit('/settings', signedIn(testUser));
    user.click(screen.getByRole('tab', { name: 'Account' }));
    await settle(50);
    await open();
  };

  test('forgets the typed password when the dialog is closed', async () => {
    await start();
    user.type(screen.getByLabelText('Current Password'), 'secret');
    user.click(button('Cancel'));
    await settle();
    await open();
    assert.equal(screen.getByLabelText('Current Password').value, '');
  });

  test('runs once and cannot be left half way', async (t) => {
    const answer = deferred();
    const confirm = t.mock.method(
      supabase.auth,
      'confirmPassword',
      () => answer.promise as never
    );
    await start();
    user.type(screen.getByLabelText('Current Password'), 'secret');
    user.click(button('Confirm'));
    await waitFor(
      () => screen.getByRole('dialog').textContent.includes('in progress'),
      'the progress'
    );
    for (const name of ['Confirm', 'Cancel', 'Close dialog'])
      assert.equal(button(name).disabled, true);
    user.click(button('Confirm'));
    await waitFor(
      () => document.activeElement!.getAttribute('role') === 'dialog',
      'the focus'
    );
    user.keyDown(document.activeElement!, 'Escape');
    user.click(screen.getByRole('dialog').parentElement!.firstElementChild!);
    assert.equal(confirm.mock.callCount(), 1);
    assert.ok(screen.getByRole('dialog'));
    assert.equal(window.location.pathname, '/settings');
    answer.resolve({ data: {}, error: { message: 'Offline' } });
    await waitFor(() => screen.queryByRole('alert'), 'the reason');
    assert.equal(screen.getByRole('alert').textContent, 'Offline');
    assert.equal(button('Confirm').disabled, false);
    assert.equal(
      screen.getByRole('dialog').textContent.includes('in progress'),
      false
    );
    assert.equal(callsTo('POST', '/rest/v1/rpc/delete_own_account').length, 0);
    confirm.mock.mockImplementation(() => new Promise(() => {}) as never);
    user.click(button('Confirm'));
    await waitFor(() => !screen.queryByRole('alert'), 'the second try');
    assert.equal(confirm.mock.callCount(), 2);
  });
});

describe('the email address', () => {
  const show = () => {
    const alerts: unknown[][] = [];
    const card = (currentEmail: string) =>
      h(EmailCard, {
        currentEmail,
        showAlert: (...args: unknown[]) => void alerts.push(args)
      });
    const view = render(card('old@b.test'));
    return { alerts, change: (email: string) => view.rerender(card(email)) };
  };
  const field = () => screen.getByLabelText('Email Address');

  test('is sent only when it is another real address', () => {
    show();
    assert.equal(button('Update Email').disabled, true);
    assert.equal(field().getAttribute('aria-invalid'), 'false');
    user.type(field(), 'OLD@b.test');
    assert.equal(button('Update Email').disabled, true);
    user.type(field(), 'x');
    assert.equal(field().getAttribute('aria-invalid'), 'true');
    user.type(field(), 'nonsense');
    assert.equal(field().getAttribute('aria-invalid'), 'true');
    assert.equal(button('Update Email').disabled, true);
    user.type(field(), '');
    assert.equal(field().getAttribute('aria-invalid'), 'false');
    user.type(field(), 'new@b.test');
    assert.equal(button('Update Email').disabled, false);
  });

  test('is locked while it is sent and explained afterwards', async (t) => {
    const answer = deferred();
    const update = t.mock.method(
      supabase.auth,
      'updateUser',
      () => answer.promise as never
    );
    const { alerts, change } = show();
    user.type(field(), ' new@b.test ');
    user.keyDown(field(), 'Enter');
    await waitFor(
      () => screen.queryByRole('button', { name: 'Sending…' }),
      'the busy button'
    );
    assert.equal(field().disabled, true);
    user.keyDown(field(), 'Enter');
    answer.resolve({ error: null });
    await waitFor(() => alerts.length === 1, 'the notice');
    assert.deepEqual(update.mock.calls[0]!.arguments, [
      { email: 'new@b.test' }
    ]);
    assert.equal(update.mock.callCount(), 1);
    assert.equal(alerts[0]![0], 'Confirm your new email');
    assert.match(String(alerts[0]![1]), /confirmation link to new@b\.test\./);
    await settle();
    assert.equal(field().disabled, false);
    change('new@b.test');
    assert.equal(field().value, 'new@b.test');
    assert.equal(button('Update Email').disabled, true);
  });
});

describe('who is signed in', () => {
  const show = (props: object = {}) =>
    render(
      h(IdentityHeader, {
        displayName: '',
        email: null,
        loading: false,
        onSaveName: () => Promise.resolve(),
        isAuthenticated: false,
        ...props
      })
    );
  const name = () => document.querySelector('p')!.textContent;

  test('is named even without a name', () => {
    show();
    assert.equal(name(), 'Local user');
    assert.equal(screen.getAllByText('Not synchronized').length, 1);
    cleanup();
    show({ isAuthenticated: true, email: 'a@b.test' });
    assert.equal(name(), 'ChessViewer user');
    assert.equal(screen.getAllByText('a@b.test').length, 1);
  });

  test('can change the name once per save', async () => {
    const answer = deferred();
    const saved: string[] = [];
    show({
      displayName: 'Ada',
      onSaveName: (next: string) => {
        saved.push(next);
        return answer.promise;
      }
    });
    user.click(button('Edit display name'));
    const field = screen.getByLabelText('Display name');
    assert.equal(field.value, 'Ada');
    assert.equal(button('Save display name').disabled, true);
    user.type(field, ' Bea ');
    user.click(button('Save display name'));
    await waitFor(
      () => button('Save display name').textContent === 'Saving…',
      'the busy button'
    );
    assert.equal(field.disabled, true);
    assert.equal(button('Cancel editing display name').disabled, true);
    user.click(button('Save display name'));
    answer.resolve(undefined);
    await waitFor(
      () => screen.queryByRole('button', { name: 'Edit display name' }),
      'the closed editor'
    );
    assert.deepEqual(saved, ['Bea']);
  });
});

test('the account details show what is known and copy the short id', async () => {
  const id = 'abcdef12-3456';
  const show = (props: object) =>
    render(
      h(AccountDetails, {
        provider: null,
        createdAt: null,
        lastSignInAt: null,
        userId: null,
        isAuthenticated: false,
        ...props
      })
    );
  show({ userId: id });
  assert.equal(document.body.textContent, 'Account DetailsAccountLocal only');
  cleanup();
  show({
    provider: 'email',
    createdAt: 'May',
    lastSignInAt: 'June',
    userId: id,
    isAuthenticated: true
  });
  assert.equal(
    document.body.textContent,
    `Account DetailsSign-in methodemailMember sinceMayLast sign-inJuneUser ID${id}Support Verification IDABCDEF12`
  );
  const [full, short] = screen.getAllByRole('button');
  user.click(short!);
  await settle();
  assert.equal(clipboard.text, 'ABCDEF12');
  assert.deepEqual(
    [full!, short!].map((copy) => copy.querySelector('.copiedIcon') !== null),
    [false, true]
  );
});
