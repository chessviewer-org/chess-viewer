import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, createRef } from 'react';

import { Check, Copy, Cpu, Plus } from '@/assets/icons';
import { CommandBar } from '@/modules/editor/components/CommandBar';
import { ShareDialog } from '@/modules/editor/components/ShareDialog';
import { ToolMenu } from '@/modules/editor/components/ToolMenu';
import { FenInputToolbar } from '@/modules/editor/fen/components/FenInputToolbar';

import { settle } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

afterEach(() => {
  cleanup();
  restoreStubs();
});

const noop = () => {};
const button = (name: string) => screen.getByRole('button', { name });
const drawing = (Icon: typeof Check) => {
  const { container, unmount } = render(h(Icon, null));
  const shape = container.querySelector('svg')!.innerHTML;
  unmount();
  assert.notEqual(shape, '');
  return shape;
};
const iconOf = (name: string) => button(name).querySelector('svg')!.innerHTML;

describe('what a control shows', () => {
  test('the copy button turns into a check and lets go of its timer', async (t) => {
    const [check, copy] = [drawing(Check), drawing(Copy)];
    const { unmount } = render(
      h(CommandBar, {
        onUndo: noop,
        onRedo: noop,
        canUndo: true,
        canRedo: true,
        onFlip: noop,
        onCopyImage: () => Promise.resolve(true),
        onShare: noop,
        onDownload: noop,
        onToggleAnalysis: noop,
        analysisOpen: false,
        analysisPanelId: 'panel'
      })
    );
    assert.equal(iconOf('Copy board image to clipboard'), copy);
    const set = t.mock.method(globalThis, 'setTimeout');
    user.click(button('Copy board image to clipboard'));
    await settle();
    assert.equal(iconOf('Board image copied'), check);
    const timer = set.mock.calls.find(
      ({ arguments: [, delay] }) => delay === 1500
    )!.result;
    const clear = t.mock.method(globalThis, 'clearTimeout');
    unmount();
    assert.equal(
      clear.mock.calls.some(({ arguments: [id] }) => id === timer),
      true
    );
  });

  test('the batch button shows a plus or a check', () => {
    const [check, plus] = [drawing(Check), drawing(Plus)];
    const icon = (inBatch: boolean) => {
      render(
        h(FenInputToolbar, {
          inBatch,
          isFavorite: false,
          onAddToBatch: noop,
          onToggleFavorite: noop,
          onStartPosition: noop,
          onClearBoard: noop
        })
      );
      const shape = iconOf('Add to batch');
      cleanup();
      return shape;
    };
    assert.equal(icon(false), plus);
    assert.equal(icon(true), check);
  });

  test('the share dialog shows a link until it is copied', () => {
    const [check, link] = [drawing(Check), drawing(Copy)];
    const show = (copied: boolean) =>
      render(
        h(ShareDialog, {
          isOpen: true,
          onClose: noop,
          positionUrl: 'https://chessviewer.test/#x',
          copied,
          onCopyLink: noop
        })
      );
    show(false);
    assert.equal(iconOf('Copy link'), link);
    assert.equal(document.querySelectorAll('.copied').length, 0);
    assert.equal(screen.getByRole('dialog').getAttribute('tabindex'), '-1');
    cleanup();
    show(true);
    assert.equal(iconOf('Copied'), check);
    assert.equal(document.querySelectorAll('.copied').length, 1);
  });
});

describe('the menu of board tools on the page', () => {
  const show = () => {
    const heard: string[] = [];
    const { container } = render(
      h(
        'div',
        null,
        h(ToolMenu, {
          label: 'Turn',
          hint: 'Turn the board',
          Icon: Cpu,
          boundaryRef: createRef<HTMLElement>(),
          disabled: false,
          items: ['One', 'Two'].map((label) => ({
            id: label,
            label,
            hint: label,
            onSelect: noop
          }))
        }),
        h('button', { type: 'button' }, 'Elsewhere')
      )
    );
    container.addEventListener(
      'keydown',
      (event) => void heard.push((event as KeyboardEvent).key)
    );
    return heard;
  };
  const isOpen = () => screen.queryByRole('menu') !== null;
  const trigger = () => button('Turn');

  test('uses only the keys it knows', () => {
    const heard = show();
    assert.equal(user.keyDown(trigger(), 'x'), true);
    assert.equal(user.keyDown(trigger(), 'ArrowDown'), false);
    const item = () => document.activeElement!;
    assert.equal(user.keyDown(item(), 'ArrowDown'), false);
    assert.equal(item().textContent, 'Two');
    assert.equal(user.keyDown(item(), 'x'), true);
    assert.deepEqual(heard, ['x', 'ArrowDown', 'ArrowDown', 'x']);
    assert.equal(user.keyDown(item(), 'Escape'), false);
    assert.equal(isOpen(), false);
    assert.equal(heard.includes('Escape'), false);
  });

  test('looks open only while it is', () => {
    show();
    const look = () => [
      trigger().classList.contains('selectTriggerOpen'),
      trigger().classList.contains('selectTriggerClosed'),
      trigger().querySelector('.selectIconOpen') !== null
    ];
    assert.deepEqual(look(), [false, true, false]);
    user.click(trigger());
    assert.deepEqual(look(), [true, false, true]);
    assert.deepEqual(
      [screen.getByRole('menu'), ...screen.getAllByRole('menuitem')].map(
        (part) => part.getAttribute('tabindex')
      ),
      ['-1', '-1', '-1']
    );
  });

  test('closes when the page or another control is used', () => {
    show();
    const press = (target: Element) =>
      actSync(
        () =>
          void target.dispatchEvent(new Event('mousedown', { bubbles: true }))
      );
    user.click(trigger());
    press(screen.getByRole('menu') as unknown as Element);
    assert.equal(isOpen(), true);
    press(document.body);
    assert.equal(isOpen(), false);
    user.click(trigger());
    assert.equal(isOpen(), true);
    actSync(() => screen.getAllByRole('menuitem')[1]!.focus());
    assert.equal(isOpen(), true);
    actSync(() => button('Elsewhere').focus());
    assert.equal(isOpen(), false);
  });

  test('opens where there is room for it', () => {
    stubProperty(document.documentElement, 'clientHeight', 1000 as never);
    show();
    const host = trigger().parentElement!;
    const side = (top: number) => {
      layout(host, { top, left: 0, width: 100, height: 30 });
      user.click(trigger());
      const dropdown = screen.getByRole('menu').parentElement!;
      const result = dropdown.getAttribute('data-side');
      user.click(trigger());
      return result;
    };
    assert.deepEqual([side(0), side(900)], ['below', 'above']);
  });
});
