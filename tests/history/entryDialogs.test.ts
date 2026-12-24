import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { ConfirmationModal } from '@/modules/history/components/ConfirmationModal';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let calls: unknown[] = [];

beforeEach(() => {
  calls = [];
});
afterEach(cleanup);

describe('delete confirmation', () => {
  const dialog = (isOpen = true) =>
    h(ConfirmationModal, {
      isOpen,
      onClose: () => calls.push('close'),
      onConfirm: () => calls.push('confirm'),
      title: 'Delete from Archive',
      message: 'This action cannot be undone.',
      confirmText: 'Delete',
      doNotAskAgain: false,
      onDoNotAskAgainChange: (checked: boolean) => calls.push(checked)
    });
  const press = (name: string) =>
    user.click(screen.getByRole('button', { name }));
  const locked = () => document.body.classList.contains('modal-open');

  test('is absent and leaves the page scrollable while closed', () => {
    const view = render(dialog(false));
    assert.equal(screen.queryByRole('dialog'), null);
    assert.equal(locked(), false);
    view.rerender(dialog());
    assert.notEqual(screen.queryByRole('dialog'), null);
    assert.equal(locked(), true);
    view.rerender(dialog(false));
    assert.equal(locked(), false);
  });

  test('deletes only through its own button and then closes', () => {
    render(dialog());
    press('Cancel');
    press('Close dialog');
    assert.deepEqual(calls, ['close', 'close']);
    press('Delete');
    assert.deepEqual(calls, ['close', 'close', 'confirm', 'close']);
  });

  test('Escape and the backdrop close it, a click inside does not', () => {
    const { container } = render(dialog());
    user.click(screen.getByText('This action cannot be undone.'));
    assert.deepEqual(calls, []);
    user.keyDown(screen.getByRole('dialog'), 'Escape');
    assert.deepEqual(calls, ['close']);
    user.click(container.querySelector('[role="presentation"]')!);
    assert.deepEqual(calls, ['close', 'close']);
  });

  test('passes on the wish not to be asked again', () => {
    render(dialog());
    user.click(screen.getByRole('checkbox'));
    assert.deepEqual(calls, [true]);
  });
});
