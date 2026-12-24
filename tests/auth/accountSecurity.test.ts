import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { supabase } from '@/modules/auth/core/Supabase';
import { securityEventsService } from '@/modules/auth/security/securityEvents';
import { ModalProvider } from '@/ui/Modal/ModalProvider';
import { ActiveSessions } from '@/views/settings/components/security/ActiveSessions';
import { SecurityActivity } from '@/views/settings/components/SecurityActivity';

import { settle, waitFor } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import {
  callsTo,
  onSupabase,
  resetSupabase,
  testUser
} from '@tests/support/fakeSupabase';
import { captureConsole } from '@tests/support/globals';

const EVENTS = '/rest/v1/security_events';
const LOGOUT = '/auth/v1/logout';

const row = (id: string, event_type: string) => ({
  id,
  event_type,
  created_at: '2026-12-18T08:30:00.000Z'
});

describe('recent security activity', () => {
  beforeEach(resetSupabase);
  afterEach(cleanup);

  const items = () =>
    screen
      .getAllByRole('listitem')
      .map((item) => [
        item.querySelector('.eventLabel')!.textContent,
        item.querySelector('.eventTime')!.textContent,
        item.querySelector('.dot')!.hasAttribute('data-failed')
      ]);

  test('lists the five latest events in words and marks failures', async () => {
    onSupabase('GET', EVENTS, () => ({
      body: [
        row('1', 'LOGIN_SUCCESS'),
        row('2', 'LOGIN_FAILURE'),
        { ...row('3', 'SOMETHING_NEW'), created_at: 'unknown' }
      ]
    }));
    render(h(SecurityActivity, { refreshSignal: {} }));
    assert.equal(screen.getAllByText('Loading activity…').length, 1);
    await waitFor(() => screen.queryByRole('list'), 'the events');
    assert.deepEqual(items(), [
      ['Successful sign-in', 'Dec 18, 08:30 AM', false],
      ['Failed sign-in attempt', 'Dec 18, 08:30 AM', true],
      ['SOMETHING_NEW', '', false]
    ]);
    const query = new URLSearchParams(callsTo('GET', EVENTS)[0]!.search);
    assert.equal(query.get('limit'), '5');
    assert.equal(query.get('order'), 'created_at.desc.nullslast');
  });

  test('says when there is nothing and reloads on a new signal', async () => {
    const view = render(h(SecurityActivity, { refreshSignal: {} }));
    await waitFor(
      () => screen.queryByText('No recent activity to show.'),
      'the empty state'
    );
    onSupabase('GET', EVENTS, () => ({ body: [row('1', 'MFA_ENABLED')] }));
    view.rerender(h(SecurityActivity, { refreshSignal: {} }));
    await waitFor(() => screen.queryByRole('list'), 'the new event');
    assert.deepEqual(
      items().map(([label]) => label),
      ['Two-factor enabled']
    );
  });

  test('an answer that comes too late does not replace the newer one', async (t) => {
    const answers: ((events: unknown) => void)[] = [];
    t.mock.method(
      securityEventsService,
      'recent',
      () => new Promise((resolve) => answers.push(resolve)) as never
    );
    const event = (eventType: string) => [
      { id: eventType, eventType, createdAt: '2026-12-18T08:30:00Z' }
    ];
    const view = render(h(SecurityActivity, { refreshSignal: {} }));
    view.rerender(h(SecurityActivity, { refreshSignal: {} }));
    await actAsync(async () => {
      answers[1]!(event('MFA_ENABLED'));
      answers[0]!(event('MFA_DISABLED'));
      await settle();
    });
    assert.deepEqual(
      items().map(([label]) => label),
      ['Two-factor enabled']
    );
  });

  test('a failed request is logged and said, not shown as no activity', async (t) => {
    const errors = captureConsole(t, 'error');
    onSupabase('GET', EVENTS, () => ({
      status: 500,
      body: { message: 'down', code: 'XX000' }
    }));
    render(h(SecurityActivity, { refreshSignal: {} }));
    await waitFor(
      () => screen.queryByText('Your recent activity could not be loaded.'),
      'the failure'
    );
    assert.equal(screen.queryByText('No recent activity to show.'), null);
    assert.equal(errors().length, 1);
  });
});

describe('signing out everywhere', () => {
  beforeEach(async () => {
    resetSupabase();
    await supabase.auth.signInWithPassword({
      email: testUser.email!,
      password: 'correct horse'
    });
  });
  afterEach(async () => {
    cleanup();
    await supabase.auth.signOut();
  });

  const start = async () => {
    render(h(ModalProvider, null, h(ActiveSessions, null)));
    user.click(screen.getByRole('button', { name: 'Sign out everywhere' }));
    await settle();
  };
  const answer = async (name: string | RegExp) => {
    const dialog = screen.getByRole('dialog');
    const button = dialog
      .querySelectorAll('button')
      .find((entry) => entry.textContent.match(name));
    assert.ok(button, dialog.textContent);
    user.click(button);
    await settle(50);
  };

  test('does nothing until it is confirmed', async () => {
    await start();
    assert.match(
      screen.getByRole('dialog').textContent,
      /signs you out on every device/
    );
    await answer(/cancel/i);
    assert.deepEqual(callsTo('POST', LOGOUT), []);
  });

  test('ends every session', async () => {
    await start();
    const button = () => {
      const { textContent, disabled } =
        document.querySelector<HTMLButtonElement>('.signOutButton')!;
      return [textContent, disabled];
    };
    assert.deepEqual(button(), ['Sign out everywhere', false]);
    await answer(/^(confirm|continue|ok|yes)/i);
    assert.deepEqual(button(), ['Signing out…', true]);
    assert.deepEqual(
      callsTo('POST', LOGOUT).map((call) => call.search),
      ['?scope=global']
    );
  });

  test('explains a failure and can be tried again', async (t) => {
    const warnings = captureConsole(t, 'warn');
    onSupabase('POST', LOGOUT, () => ({
      status: 500,
      body: { message: 'down' }
    }));
    await start();
    await answer(/^(confirm|continue|ok|yes)/i);
    assert.match(
      screen.getByRole('dialog').textContent,
      /Could not sign out everywhere/
    );
    assert.equal(warnings().length, 1);
    await answer(/^confirm/i);
    assert.equal(
      screen.getByRole('button', { name: 'Sign out everywhere' }).disabled,
      false
    );
  });
});
