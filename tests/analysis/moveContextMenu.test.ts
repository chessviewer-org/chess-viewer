import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { type ComponentProps, createElement as h, useState } from 'react';

import { MoveContextMenu } from '@/modules/analysis/tree/view/MoveContextMenu';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

import { branchedGame } from './analysisFixtures';

const LABELS = [
  'New variation line',
  'Promote to main line',
  'Delete move and continuation',
  'Delete moves before this',
  'Delete moves after this',
  'Restore last edit'
] as const;

function captureFrames() {
  const frames: Array<() => void> = [];
  stubGlobal('requestAnimationFrame', (frame: () => void) =>
    frames.push(frame)
  );
  return () => frames.splice(0).forEach((frame) => frame());
}

const item = (name: string) => screen.getByRole('menuitem', { name });

function open(
  pick: (ids: ReturnType<typeof branchedGame>) => number,
  canRestore = true
) {
  const game = branchedGame();
  const id = pick(game);
  const calls: unknown[] = [];
  const trigger = document.createElement('button');
  document.body.appendChild(trigger);
  stubProperty(document.documentElement, 'clientHeight', 600);
  stubProperty(trigger, 'getBoundingClientRect', () => ({
    left: 10,
    right: 60,
    top: 100,
    bottom: 120,
    width: 50,
    height: 20
  }));

  function Menu() {
    const [shown, setShown] = useState(true);
    const props: ComponentProps<typeof MoveContextMenu> = {
      anchor: { id, trigger },
      tree: game.tree,
      onClose: () => {
        calls.push('close');
        setShown(false);
      },
      onEdit: (action) => calls.push(action),
      onVariation: (move) => calls.push(['variation', move]),
      canRestore,
      onRestore: () => calls.push('restore')
    };
    return shown ? h(MoveContextMenu, props) : null;
  }

  render(h(Menu, null));
  return { calls, id, trigger };
}

describe('move menu', () => {
  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
    restoreStubs();
  });

  test('offers only what fits the move', () => {
    const disabled = (
      pick: (ids: ReturnType<typeof branchedGame>) => number,
      canRestore: boolean
    ) => {
      open(pick, canRestore);
      const names = LABELS.filter((label) => item(label).disabled);
      cleanup();
      return names;
    };
    assert.deepEqual(
      disabled(({ c5 }) => c5, true),
      []
    );
    assert.deepEqual(
      disabled(({ nc3 }) => nc3, false),
      ['Delete moves after this', 'Restore last edit']
    );
    assert.deepEqual(
      disabled(({ e4 }) => e4, true),
      ['Promote to main line']
    );
    assert.deepEqual(
      disabled(() => 0, true),
      [
        'Promote to main line',
        'Delete move and continuation',
        'Delete moves before this'
      ]
    );
  });

  test('every action is sent for its move, then the menu closes', () => {
    const expected: Array<[string, (id: number) => unknown]> = [
      ['New variation line', (id) => ['variation', id]],
      ['Promote to main line', (id) => ({ type: 'promote', id })],
      ['Delete move and continuation', (id) => ({ type: 'delete', id })],
      ['Delete moves before this', (id) => ({ type: 'deleteBefore', id })],
      ['Delete moves after this', (id) => ({ type: 'deleteAfter', id })],
      ['Restore last edit', () => 'restore']
    ];
    for (const [label, action] of expected) {
      const { calls, id } = open(({ c5 }) => c5);
      user.click(item(label));
      assert.deepEqual(calls, [action(id), 'close'], label);
      cleanup();
    }
  });

  test('Escape gives the focus back, if the move is still there', () => {
    const runFrame = captureFrames();
    const { calls, trigger } = open(({ c5 }) => c5);
    assert.equal(user.keyDown(screen.getByRole('menu'), 'Escape'), false);
    runFrame();
    assert.deepEqual(calls, ['close']);
    assert.equal(document.activeElement === trigger, true);
    cleanup();
    const gone = open(({ c5 }) => c5);
    gone.trigger.remove();
    trigger.focus();
    user.keyDown(screen.getByRole('menu'), 'Escape');
    runFrame();
    assert.equal(document.activeElement === gone.trigger, false);
  });

  test('is left with a press outside and keeps its keys to itself', () => {
    const { calls, trigger } = open(({ c5 }) => c5);
    const menu = screen.getByRole('menu');
    const down = (target: Element) =>
      actSync(() => {
        target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      });
    down(menu as unknown as Element);
    down(trigger);
    assert.deepEqual(calls, []);
    let heard = 0;
    const listen = () => void heard++;
    document.addEventListener('keydown', listen);
    user.keyDown(menu, 'ArrowDown');
    user.keyDown(menu, 'x');
    document.removeEventListener('keydown', listen);
    assert.equal(heard, 0);
    down(document.body);
    assert.deepEqual(calls, ['close']);
  });

  test('gives the focus back without moving the page', () => {
    const runFrame = captureFrames();
    const focused: unknown[] = [];
    for (const key of ['Escape', 'Tab']) {
      const { trigger } = open(({ c5 }) => c5);
      stubProperty(trigger, 'focus', (options?: FocusOptions) =>
        focused.push([key, options])
      );
      user.keyDown(screen.getByRole('menu'), key);
      runFrame();
      cleanup();
    }
    assert.deepEqual(focused, [
      ['Escape', { preventScroll: true }],
      ['Tab', { preventScroll: true }]
    ]);
  });

  test('is one stop for the keyboard', () => {
    open(({ c5 }) => c5);
    const menu = screen.getByRole('menu');
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    assert.equal(items.length, 7);
    assert.deepEqual(
      new Set([menu, ...items].map((entry) => entry.getAttribute('tabindex'))),
      new Set(['-1'])
    );
  });

  test('Tab leaves from the move, arrows walk the actions', () => {
    const { calls, trigger } = open(({ c5 }) => c5);
    const menu = screen.getByRole('menu');
    item(LABELS[0]).focus();
    assert.equal(user.keyDown(menu, 'ArrowDown'), false);
    assert.equal(document.activeElement?.textContent, LABELS[1]);
    assert.equal(user.keyDown(menu, 'x'), true);
    assert.equal(user.keyDown(menu, 'Tab'), true);
    assert.equal(document.activeElement === trigger, true);
    assert.deepEqual(calls, ['close']);
  });
});
