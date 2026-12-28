import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { type ComponentProps, createElement as h } from 'react';

import { selectAnalysisNode } from '@/modules/analysis/tree/operations';
import { editAnalysisTree } from '@/modules/analysis/tree/treeEdits';
import { MoveHistory } from '@/modules/analysis/tree/view/MoveHistory';

import { actSync } from '@tests/support/dom';
import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

import { branchedGame } from './analysisFixtures';

type Props = ComponentProps<typeof MoveHistory>;

function move(name: string) {
  const button = screen.getByRole('button', { name: `Played ${name}` });
  layout(button, { top: 100, left: 10, width: 50, height: 20 });
  layout(document.querySelector('[data-analysis-scroll]')!, {
    top: 0,
    left: 0,
    width: 300,
    height: 400
  });
  return button;
}
const menu = () =>
  screen.queryByRole('menu')?.getAttribute('aria-label') ?? null;
const draft = () => screen.queryByRole('group', { name: 'New variation' });

let finePointer = true;

function openMenu(name: string, pointerType = 'mouse') {
  const event = new Event('contextmenu', { bubbles: true, cancelable: true });
  Object.assign(event, { pointerType });
  actSync(() => {
    (move(name) as unknown as Element).dispatchEvent(event);
  });
  return event.defaultPrevented;
}

function show(props: Partial<Props> = {}) {
  const { tree, ...ids } = branchedGame();
  const selected: number[] = [];
  const base: Props = {
    active: true,
    tree: selectAnalysisNode(tree, ids.e5),
    onSelect: (id) => void selected.push(id),
    onEdit: () => {},
    canRestore: false,
    onRestore: () => {},
    ...props
  };
  const view = render(h(MoveHistory, base));
  return {
    tree,
    ids,
    selected,
    update: (next: Partial<Props>) =>
      view.rerender(h(MoveHistory, { ...base, ...next }))
  };
}

describe('the move history', () => {
  beforeEach(() => {
    finePointer = true;
    stubProperty(document.documentElement, 'clientHeight', 600);
    const original = window.matchMedia;
    stubProperty(window, 'matchMedia', ((query: string) => ({
      ...original.call(window, query),
      matches: query === '(any-pointer: fine)' && finePointer
    })) as never);
  });
  afterEach(() => {
    cleanup();
    restoreStubs();
  });

  test('marks the current move and shows its evaluation there only', () => {
    show({ evaluation: '+0.4' });
    assert.deepEqual(
      ['e4', 'e5'].map((name) => [
        move(name).getAttribute('aria-current'),
        move(name).getAttribute('data-active'),
        move(name).textContent
      ]),
      [
        [null, 'false', 'e4'],
        ['step', 'true', 'e5+0.4']
      ]
    );
    cleanup();
    show();
    assert.equal(move('e5').textContent, 'e5');
  });

  test('shows a judgement beside its move', () => {
    const { tree, ids, update } = show();
    assert.equal(move('e5').textContent, 'e5');
    update({
      tree: editAnalysisTree(tree, {
        type: 'annotate',
        id: ids.e5,
        annotation: '!?'
      })
    });
    assert.equal(
      screen.getByRole('button', { name: 'Played e5 !?' }).textContent,
      'e5!?'
    );
  });

  test('the menu opens with a mouse or the keyboard, not with a finger', () => {
    show();
    assert.equal(openMenu('e5', 'touch'), false);
    assert.equal(menu(), null);
    assert.equal(openMenu('e5'), true);
    assert.equal(menu(), 'Actions for e5');
    assert.equal(move('e5').getAttribute('aria-expanded'), 'true');
    assert.equal(move('e4').getAttribute('aria-expanded'), 'false');
    for (const [key, shiftKey, opens] of [
      ['ContextMenu', false, true],
      ['F10', true, true],
      ['F10', false, false],
      ['a', true, false]
    ] as const) {
      cleanup();
      show();
      assert.equal(user.keyDown(move('e4'), key, { shiftKey }), !opens);
      assert.equal(menu(), opens ? 'Actions for e4' : null);
    }
    cleanup();
    finePointer = false;
    show();
    assert.equal(openMenu('e5'), false);
    assert.equal(menu(), null);
  });

  test('the menu goes away with a selection or with the panel', () => {
    const { ids, selected, update } = show();
    openMenu('e5');
    user.click(move('e4'));
    assert.deepEqual(selected, [ids.e4]);
    assert.equal(menu(), null);
    openMenu('e5');
    update({ active: false });
    assert.equal(menu(), null);
    update({ active: true });
    assert.equal(menu(), null);
  });

  test('the current move is brought into view', () => {
    const { tree, ids, update } = show({ evaluation: '+0.4' });
    for (const name of ['e4', 'e5', 'Nf3', 'c5', 'Nc3']) move(name);
    const list = document.querySelector('[data-analysis-scroll]')!;
    list.scrollTop = 50;
    update({ tree: selectAnalysisNode(tree, 0) });
    assert.equal(list.scrollTop, 0);
    list.scrollTop = 50;
    update({ active: false, tree: selectAnalysisNode(tree, ids.e4) });
    update({ active: false, tree: selectAnalysisNode(tree, 0) });
    assert.equal(list.scrollTop, 50);
  });

  test('moves in a variation are set inline and numbered', () => {
    show();
    const looks = ['e4', 'e5', 'c5', 'Nc3'].map((name) => {
      const { className, children } = move(name);
      return [
        className.trim(),
        [...children].map((part) => [part.className, part.textContent])
      ];
    });
    const number = (text: string) => [['historyVariationNumber', text]];
    assert.deepEqual(looks, [
      ['historyMove', []],
      ['historyMove', []],
      ['historyMove historyInlineMove', number('1…')],
      ['historyMove historyInlineMove', number('2.')]
    ]);
  });

  test('a new variation is drafted until another move is chosen', () => {
    const { tree, ids, selected, update } = show();
    openMenu('e5');
    user.click(screen.getByRole('menuitem', { name: 'New variation line' }));
    assert.deepEqual(selected, [ids.e4]);
    const before = selectAnalysisNode(tree, ids.e4);
    openMenu('e5');
    update({ tree: before });
    openMenu('e5');
    user.click(screen.getByRole('menuitem', { name: 'New variation line' }));
    assert.equal(draft() === null, false);
    user.click(screen.getByRole('button', { name: 'Cancel new variation' }));
    assert.equal(selected.at(-1), ids.e5);
    update({ tree: selectAnalysisNode(tree, ids.nf3) });
    assert.equal(draft(), null);
    update({ tree: before });
    assert.equal(draft(), null);
  });
});
