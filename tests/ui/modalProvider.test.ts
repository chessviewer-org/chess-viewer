import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h, useLayoutEffect } from 'react';

import { HistoryEntryEditor } from '@/modules/history/components/HistoryEntryEditor';
import { useModal } from '@/ui/Modal/hooks/useModal';
import { ModalProvider } from '@/ui/Modal/ModalProvider';

import { settle } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import {
  cleanup,
  render,
  screen,
  user,
  visitPath
} from '@tests/support/domEnvironment';

type Dialogs = ReturnType<typeof useModal>;
let dialogs: Dialogs;

function Reader({ onReady }: { onReady: (value: Dialogs) => void }) {
  const value = useModal();
  useLayoutEffect(() => onReady(value), [onReady, value]);
  return null;
}

beforeEach(() => {
  visitPath('/');
  const onReady = (value: Dialogs) => {
    dialogs = value;
  };
  render(h(ModalProvider, null, h(Reader, { onReady })));
});
afterEach(cleanup);

const shown = () => screen.queryByRole('dialog');
const press = (name: string) =>
  user.click(screen.getByRole('button', { name }));

async function ask(kind: 'showAlert' | 'showConfirm', answer: string) {
  let result: unknown = 'waiting';
  await actAsync(async () => {
    void dialogs[kind]('Title', 'Message').then((value) => {
      result = value;
    });
    await settle();
  });
  assert.equal(result, 'waiting');
  assert.equal(shown()!.querySelector('h3')!.textContent, 'Title');
  assert.equal(shown()!.querySelector('.alertMessage')!.textContent, 'Message');
  const type = shown()!.querySelector('.alertIconWrap svg')!;
  const icon = type.getAttribute('class')!.split(' ').at(-1);
  press(answer);
  await actAsync(settle);
  assert.equal(shown(), null);
  return [icon, result];
}

describe('the shared dialogs', () => {
  test('a question is answered with yes or no', async () => {
    assert.deepEqual(await ask('showConfirm', 'Confirm'), [
      'alertIconWarning',
      true
    ]);
    assert.deepEqual(await ask('showConfirm', 'Cancel'), [
      'alertIconWarning',
      false
    ]);
    assert.deepEqual(await ask('showConfirm', 'Close dialog'), [
      'alertIconWarning',
      false
    ]);
  });

  test('a message ends whichever way it is closed', async () => {
    assert.deepEqual(await ask('showAlert', 'Confirm'), [
      'alertIconInfo',
      undefined
    ]);
    assert.deepEqual(await ask('showAlert', 'Cancel'), [
      'alertIconInfo',
      undefined
    ]);
  });

  test('nothing is shown before it is asked for', () => {
    assert.equal(shown(), null);
  });

  for (const [tab, address] of [
    ['signin', '/auth/sign-in'],
    ['signup', '/auth/sign-up'],
    ['security', '/settings?tab=security']
  ] as const)
    test(`${tab} opens ${address}`, async () => {
      await actAsync(async () => dialogs.openAuthModal(tab));
      assert.equal(`${location.pathname}${location.search}`, address);
    });
});

describe('the dialog of a saved position', () => {
  const entry = {
    id: 4,
    fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
    createdAt: 1,
    lastActiveAt: 1,
    source: 'manual' as const,
    isFavorite: false,
    title: 'First'
  };
  const editor = (props: object) =>
    h(HistoryEntryEditor, {
      entry: null,
      knownTags: [],
      onClose: () => {},
      onSave: () => {},
      onResolveConflict: () => {},
      ...props
    });
  const title = () => document.querySelector('input')!;

  test('is open only for an entry', () => {
    render(editor({}));
    assert.equal(shown(), null);
    cleanup();
    render(editor({ entry }));
    assert.equal(
      shown()!.querySelector('h3')!.textContent,
      'Edit position details'
    );
    assert.equal(title().value, 'First');
    assert.equal(document.querySelectorAll('form').length, 1);
  });

  test('starts again when the entry changes elsewhere, not on a rerender', () => {
    const { rerender } = render(editor({ entry }));
    user.type(title(), 'Typed');
    rerender(editor({ entry: { ...entry } }));
    assert.equal(title().value, 'Typed');
    rerender(editor({ entry: { ...entry, updatedAt: 1, title: 'Synced' } }));
    assert.equal(title().value, 'Synced');
  });

  test('its form is handled by the page', () => {
    render(editor({ entry }));
    assert.equal(document.querySelector('textarea')!.getAttribute('rows'), '5');
    const event = new Event('submit', { bubbles: true, cancelable: true });
    document.querySelector('form')!.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
  });
});
