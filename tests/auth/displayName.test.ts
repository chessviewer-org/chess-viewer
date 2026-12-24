import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { IdentityHeader } from '@/views/settings/components/account/IdentityHeader';

import { settle } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const button = (name: string) => screen.getByRole('button', { name });
const field = () => screen.getByLabelText('Display name');
const alert = () => screen.queryByRole('alert')?.textContent ?? null;
const edit = () => user.click(button('Edit display name'));

function show(props: object = {}) {
  render(
    h(IdentityHeader, {
      displayName: 'Ada',
      email: null,
      loading: false,
      onSaveName: () => Promise.resolve(),
      isAuthenticated: false,
      ...props
    })
  );
}

describe('the name of the account', () => {
  test('gives the avatar its first letter, or an icon without a name', () => {
    const avatar = () => {
      const { textContent } = document.querySelector('.avatar')!;
      const icon = document.querySelector('.avatarIcon') !== null;
      cleanup();
      return [textContent, icon];
    };
    show();
    assert.deepEqual(avatar(), ['A', false]);
    show({ displayName: '' });
    assert.deepEqual(avatar(), ['', true]);
  });

  test('shows the address only of a signed-in account that has one', () => {
    const badge = (props: object) => {
      show(props);
      const found = document.querySelector('.badge') !== null;
      cleanup();
      return found;
    };
    assert.deepEqual(
      [
        badge({ isAuthenticated: true, email: 'a@b.test' }),
        badge({ isAuthenticated: true }),
        badge({ email: 'a@b.test' })
      ],
      [false, true, true]
    );
  });

  test('is not saved while it is empty or the same', async () => {
    const saved: string[] = [];
    show({
      onSaveName: (name: string) => {
        saved.push(name);
        return Promise.resolve();
      }
    });
    for (const [text, sent] of [
      ['  ', []],
      ['Ada', []],
      ['B', ['B']]
    ] as const) {
      edit();
      assert.equal(
        screen.queryByRole('button', { name: 'Edit display name' }) === null,
        true
      );
      user.type(field(), text);
      assert.equal(button('Save display name').disabled, sent.length === 0);
      user.keyDown(field(), 'Enter');
      await settle();
      assert.deepEqual(saved, sent);
      assert.ok(button('Edit display name'));
    }
    edit();
    assert.equal(field().disabled, false);
  });

  test('explains a failed save until the next try', async () => {
    const answers = [
      () => Promise.reject(new Error('Offline')),
      () => new Promise<void>(() => {})
    ];
    show({ onSaveName: () => answers.shift()!() });
    edit();
    user.type(field(), 'Bea');
    user.click(button('Save display name'));
    await settle();
    assert.equal(alert(), 'Offline');
    assert.equal(field().disabled, false);
    assert.equal(user.keyDown(field(), 'Escape'), false);
    edit();
    assert.equal(alert(), null);
    assert.equal(field().value, 'Ada');
  });

  test('drops the last explanation while it tries again', async () => {
    const answers = [
      () => Promise.reject(new Error('Offline')),
      () => new Promise<void>(() => {})
    ];
    show({ onSaveName: () => answers.shift()!() });
    edit();
    user.type(field(), 'Bea');
    user.click(button('Save display name'));
    await settle();
    assert.equal(alert(), 'Offline');
    user.click(button('Save display name'));
    await settle();
    assert.equal(alert(), null);
    assert.equal(field().disabled, true);
  });
});
