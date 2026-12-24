import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { Pencil } from '@/assets/icons';
import { Modal } from '@/ui/Modal/Modal';
import { ModalShell } from '@/ui/Modal/ModalShell';
import styles from '@/ui/Modal/styles/modal.module.scss';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let closed = 0;
const close = () => void closed++;

beforeEach(() => {
  closed = 0;
});
afterEach(cleanup);

const dialogs = {
  Modal: (isOpen: boolean) =>
    h(Modal, { isOpen, title: 'Sure?', onConfirm: () => {}, onCancel: close }),
  ModalShell: (isOpen: boolean) =>
    h(ModalShell, { isOpen, title: 'Sure?', onClose: close, children: 'Text' })
};

for (const [name, dialog] of Object.entries(dialogs))
  describe(name, () => {
    test('keeps focus and scrolling to itself while it is open', () => {
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      outside.focus();
      const view = render(dialog(false));
      const locked = () => document.body.classList.contains('modal-open');
      assert.equal(locked(), false);
      view.rerender(dialog(true));
      assert.equal(locked(), true);
      const panel = screen.getByRole('dialog');
      assert.equal(panel.getAttribute('tabindex'), '-1');
      assert.equal(
        document.activeElement,
        screen.getByRole('button', { name: 'Close dialog' })
      );
      view.rerender(dialog(false));
      assert.equal(locked(), false);
      assert.equal(document.activeElement, outside);
      outside.remove();
    });

    test('uses Escape itself, so the page behind it does not react', () => {
      let page = 0;
      const listen = () => void page++;
      document.addEventListener('keydown', listen);
      render(dialog(true));
      const panel = screen.getByRole('dialog');
      user.keyDown(panel, 'a');
      user.keyDown(panel, 'Escape', { isComposing: true });
      assert.deepEqual([closed, page], [0, 2]);
      assert.equal(user.keyDown(panel, 'Escape'), false);
      assert.deepEqual([closed, page], [1, 2]);
      document.removeEventListener('keydown', listen);
    });
  });

test('a busy dialog holds the focus and cannot be left', () => {
  const view = (busy: boolean) =>
    h(Modal, {
      isOpen: true,
      busy,
      title: 'Sure?',
      onConfirm: () => {},
      onCancel: close
    });
  const { container, rerender } = render(view(false));
  const focused = () =>
    document.activeElement === (screen.getByRole('dialog') as unknown);
  const leave = () =>
    user.click(container.querySelector('[role="presentation"]')!);
  assert.equal(focused(), false);
  rerender(view(true));
  assert.equal(focused(), true);
  leave();
  assert.equal(closed, 0);
  rerender(view(false));
  leave();
  assert.equal(closed, 1);
});

test('a dialog that must be answered ignores Escape and the backdrop', () => {
  const { container } = render(
    h(ModalShell, {
      isOpen: true,
      title: 'Exporting',
      onClose: close,
      disableBackdropClick: true,
      showCloseButton: false,
      children: 'Text'
    })
  );
  user.keyDown(screen.getByRole('dialog'), 'Escape');
  user.click(container.querySelector('[role="presentation"]')!);
  assert.equal(closed, 0);
  assert.equal(screen.queryByRole('button'), null);
});

test('a dialog shows its icon and is narrow only on request', () => {
  const view = (props: Partial<Parameters<typeof ModalShell>[0]>) =>
    h(ModalShell, {
      isOpen: true,
      title: 'Sure?',
      onClose: close,
      children: 'Text',
      ...props
    });
  const { rerender } = render(view({}));
  const panel = () => screen.getByRole('dialog');
  const heading = () => panel().querySelector('h3')!.parentElement!;
  const narrow = () => panel().classList.contains(styles.dialogNarrow);
  assert.deepEqual([narrow(), heading().children.length], [false, 1]);
  rerender(view({ size: 'md', icon: Pencil }));
  assert.deepEqual([narrow(), heading().children.length], [true, 2]);
  rerender(view({ size: 'lg' }));
  assert.equal(narrow(), false);
});
