import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, createRef } from 'react';

import { Cpu } from '@/assets/icons';
import { BoardCoordinates } from '@/modules/editor/components/BoardCoordinates';
import { CommandBar } from '@/modules/editor/components/CommandBar';
import { ShareDialog } from '@/modules/editor/components/ShareDialog';
import { ToolMenu } from '@/modules/editor/components/ToolMenu';
import { FENInputToolbar } from '@/modules/editor/Fen/components/FENInputToolbar';

import { settle } from '@tests/support/appHarness';
import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const noop = () => {};
const focusIsOn = (element: unknown) =>
  (document.activeElement as unknown) === element;
const button = (name: string) => screen.getByRole('button', { name });

describe('the commands under the board', () => {
  const show = (extra: object = {}) => {
    const calls: string[] = [];
    const log = (name: string) => () => void calls.push(name);
    render(
      h(CommandBar, {
        onUndo: log('undo'),
        onRedo: log('redo'),
        canUndo: true,
        canRedo: false,
        onFlip: log('flip'),
        onCopyImage: () => Promise.resolve(true),
        onShare: log('share'),
        onDownload: log('download'),
        onToggleAnalysis: log('analysis'),
        analysisOpen: false,
        analysisPanelId: 'panel',
        ...extra
      })
    );
    return calls;
  };

  test('run what they say and follow what is possible', () => {
    const calls = show();
    assert.equal(button('Undo last change').disabled, false);
    assert.equal(button('Redo last change').disabled, true);
    for (const name of [
      'Undo last change',
      'Flip board orientation',
      'Computer analysis',
      'Share board'
    ])
      user.click(button(name));
    assert.deepEqual(calls, ['undo', 'flip', 'analysis', 'share']);
    const analysis = button('Computer analysis');
    assert.deepEqual(
      ['aria-pressed', 'aria-expanded', 'aria-controls'].map((name) =>
        analysis.getAttribute(name)
      ),
      ['false', 'false', 'panel']
    );
    assert.equal(analysis.classList.contains('active'), false);
  });

  test('leave undo to the analysis while it is open', () => {
    show({ analysisOpen: true });
    assert.equal(
      screen.queryByRole('button', { name: 'Undo last change' }) === null,
      true
    );
    assert.equal(
      button('Computer analysis').classList.contains('active'),
      true
    );
  });

  test('a copied image is confirmed on the button for a moment', async (t) => {
    show();
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const copy = async (name: string) => {
      user.click(button(name));
      for (let turn = 0; turn < 5; turn++) await Promise.resolve();
      actSync(noop);
    };
    const tick = (ms: number) => actSync(() => t.mock.timers.tick(ms));
    const copied = () =>
      screen.queryByRole('button', { name: 'Board image copied' }) !== null;
    await copy('Copy board image to clipboard');
    assert.equal(copied(), true);
    assert.equal(button('Board image copied').getAttribute('title'), 'Copied');
    assert.equal(
      button('Board image copied').classList.contains('success'),
      true
    );
    tick(1000);
    await copy('Board image copied');
    tick(1499);
    assert.equal(copied(), true);
    tick(1);
    assert.equal(copied(), false);
    assert.equal(
      button('Copy board image to clipboard').getAttribute('title'),
      'Copy image'
    );
  });

  test('a failed copy is not confirmed', async () => {
    show({ onCopyImage: () => Promise.resolve(false) });
    user.click(button('Copy board image to clipboard'));
    await settle();
    assert.equal(
      button('Copy board image to clipboard').getAttribute('title'),
      'Copy image'
    );
  });
});

describe('the buttons of the FEN field', () => {
  const show = (inBatch: boolean, isFavorite: boolean, extra: object = {}) =>
    render(
      h(FENInputToolbar, {
        inBatch,
        isFavorite,
        onAddToBatch: noop,
        onToggleFavorite: noop,
        onStartPosition: noop,
        onClearBoard: noop,
        ...extra
      })
    );
  const classes = (name: string) => button(name).className;

  test('show what is already saved', () => {
    show(false, false);
    assert.equal(button('Add to batch').textContent, 'Add');
    assert.equal(
      button('Add to batch').getAttribute('title'),
      'Add to batch (no redirect)'
    );
    assert.equal(button('Add to batch').getAttribute('aria-pressed'), 'false');
    assert.match(classes('Add to batch'), /toolbarBtnNeutral/);
    assert.equal(button('Save to favorites').textContent, 'Save');
    assert.equal(
      button('Save to favorites').getAttribute('title'),
      'Add to favorites'
    );
    assert.match(classes('Save to favorites'), /toolbarBtnNeutral/);
    assert.equal(
      button('Save to favorites').querySelector('svg')!.getAttribute('fill'),
      'none'
    );
    cleanup();
    show(true, true);
    assert.equal(button('Add to batch').textContent, 'Added');
    assert.equal(
      button('Add to batch').getAttribute('title'),
      'Remove from batch'
    );
    assert.equal(button('Add to batch').getAttribute('aria-pressed'), 'true');
    assert.match(classes('Add to batch'), /toolbarBtnAdded/);
    const saved = button('Saved, remove from favorites');
    assert.equal(saved.textContent, 'Saved');
    assert.equal(saved.getAttribute('title'), 'Remove from favorites');
    assert.match(saved.className, /toolbarBtnFavoriteActive/);
    assert.equal(
      saved.querySelector('svg')!.getAttribute('fill'),
      'currentColor'
    );
  });

  test('offer only what the page supports', () => {
    show(false, false, { onAddToBatch: undefined });
    assert.equal(
      screen.queryByRole('button', { name: 'Add to batch' }) === null,
      true
    );
    assert.equal(button('Paste FEN from clipboard').disabled, true);
    cleanup();
    show(false, false, { onPaste: noop });
    assert.equal(button('Paste FEN from clipboard').disabled, false);
  });
});

describe('the menu of board tools', () => {
  const show = (disabled = false, off = false) => {
    const picked: string[] = [];
    render(
      h(ToolMenu, {
        label: 'Turn',
        hint: 'Turn the board',
        Icon: Cpu,
        boundaryRef: createRef<HTMLElement>(),
        disabled,
        items: ['One', 'Two', 'Three'].map((label) => ({
          id: label,
          label,
          hint: `${label} hint`,
          disabled: off,
          onSelect: () => void picked.push(label)
        }))
      })
    );
    return picked;
  };
  const isOpen = () => screen.queryByRole('menu') !== null;
  const focused = () => document.activeElement!.textContent;

  test('opens at the end that the key asks for and moves with the keys', () => {
    show();
    const trigger = button('Turn');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(trigger.hasAttribute('aria-controls'), false);
    user.keyDown(trigger, 'x');
    assert.equal(isOpen(), false);
    user.keyDown(trigger, 'ArrowUp');
    assert.equal(focused(), 'Three');
    user.keyDown(document.activeElement!, 'Home');
    assert.equal(focused(), 'One');
    user.keyDown(document.activeElement!, 'Escape');
    assert.equal(isOpen(), false);
    assert.equal(focusIsOn(trigger), true);
    user.keyDown(trigger, 'ArrowDown');
    assert.equal(focused(), 'One');
    assert.equal(
      trigger.getAttribute('aria-controls'),
      screen.getByRole('menu').id
    );
  });

  test('runs the chosen tool once and closes', () => {
    const picked = show();
    const trigger = button('Turn');
    user.click(trigger);
    user.click(screen.getByRole('menuitem', { name: 'Two' }));
    assert.deepEqual(picked, ['Two']);
    assert.equal(isOpen(), false);
    assert.equal(focusIsOn(trigger), true);
    user.click(trigger);
    user.click(trigger);
    assert.equal(isOpen(), false);
  });

  test('takes the focus itself when no tool can be used', () => {
    show(false, true);
    user.click(button('Turn'));
    assert.equal(focusIsOn(screen.getByRole('menu')), true);
    cleanup();
    show(true);
    user.click(button('Turn'));
    assert.equal(isOpen(), false);
  });
});

describe('the letters around the board', () => {
  test('turn with it', () => {
    const labels = (flipped: boolean) => {
      render(h(BoardCoordinates, { flipped }));
      const text = document.body.textContent;
      cleanup();
      return text;
    };
    assert.equal(labels(false), '87654321abcdefgh');
    assert.equal(labels(true), '12345678hgfedcba');
  });
});

describe('the share dialog', () => {
  const show = (copied: boolean) =>
    render(
      h(ShareDialog, {
        isOpen: true,
        onClose: noop,
        fen: 'x',
        positionUrl: 'https://chessviewer.test/#x',
        copied,
        onCopyLink: noop
      })
    );

  test('keeps the page behind it still and the focus inside', () => {
    show(false);
    assert.equal(
      document.activeElement!.closest('[role="dialog"]') !== null,
      true
    );
    assert.equal(document.body.style.overflow, 'hidden');
    cleanup();
    assert.notEqual(document.body.style.overflow, 'hidden');
  });

  test('shows a check only once the link is copied', () => {
    const icon = (name: string) => button(name).querySelector('svg')!.innerHTML;
    show(false);
    const link = icon('Copy link');
    cleanup();
    show(true);
    assert.notEqual(icon('Copied'), link);
  });
});
