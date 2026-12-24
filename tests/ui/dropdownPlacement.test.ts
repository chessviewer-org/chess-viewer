import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useDropdownPlacement } from '@/lib/hooks/useDropdownPlacement';
import { buildAnalysisProps } from '@/modules/editor/hooks/analysisProps';

import { renderHook } from '@tests/support/dom';
import { stubGlobal, stubProperty } from '@tests/support/globals';
import {
  fakeDocument,
  FakeElement,
  fakeWindow,
  refTo
} from '@tests/support/uiStateEnv';

import '@tests/app/layoutSetup';

describe('useDropdownPlacement', () => {
  function mountDropdown(width: number, height: number, direction = 'ltr') {
    const anchor = new FakeElement('div');
    anchor.rect = {
      left: 700,
      right: 780,
      top: 500,
      bottom: 540,
      width: 80,
      height: 40
    };
    const menu = new FakeElement('div');
    menu.offsetWidth = width;
    menu.offsetHeight = height;
    stubProperty(menu, 'parentElement', anchor as never);
    const boundary = new FakeElement('main');
    boundary.rect = { ...boundary.rect, left: 0, right: 1000 };
    const root = fakeDocument.documentElement;
    root.clientWidth = 1000;
    stubProperty(root, 'clientHeight', 800 as never);
    stubGlobal('getComputedStyle', () => ({ direction }));
    const menuRef = refTo(menu);
    const boundaryRef = refTo(boundary);
    const h = renderHook(
      (open: boolean) => useDropdownPlacement(menuRef, open, null, boundaryRef),
      true as boolean
    );
    const placed = () => ({
      ...menu.dataset,
      maxWidth: Reflect.get(menu.style, 'maxWidth') as string,
      maxHeight: Reflect.get(menu.style, 'maxHeight') as string
    });
    return { h, menu, anchor, boundary, placed };
  }

  test('a menu without room opens above and aligns to the end', () => {
    const { h, placed } = mountDropdown(300, 600);
    assert.deepStrictEqual(placed(), {
      align: 'end',
      side: 'above',
      maxWidth: '772px',
      maxHeight: '492px'
    });
    h.unmount();
  });

  test('a menu that fits opens below and aligns to the start', () => {
    const { h, placed } = mountDropdown(292, 252);
    assert.deepStrictEqual(placed(), {
      align: 'start',
      side: 'below',
      maxWidth: '292px',
      maxHeight: '252px'
    });
    h.unmount();
  });

  test('right-to-left text measures the start from the right edge', () => {
    const { h, placed } = mountDropdown(300, 100, 'rtl');
    assert.deepStrictEqual(placed(), {
      align: 'start',
      side: 'below',
      maxWidth: '772px',
      maxHeight: '100px'
    });
    h.unmount();
  });

  test('without room on either side it takes the wider one', () => {
    const align = (direction: string, left: number, right: number) => {
      const { h, anchor, placed } = mountDropdown(2000, 100, direction);
      anchor.rect = { ...anchor.rect, left, right };
      fakeWindow.dispatchEvent(new Event('resize'));
      const { align: side, maxWidth } = placed() as Record<string, string>;
      h.unmount();
      return [side, maxWidth];
    };
    assert.deepStrictEqual(align('ltr', 700, 780), ['end', '772px']);
    assert.deepStrictEqual(align('rtl', 700, 780), ['start', '772px']);
    assert.deepStrictEqual(align('rtl', 200, 280), ['end', '792px']);
    assert.deepStrictEqual(align('ltr', 460, 540), ['start', '532px']);
  });

  test('a menu outside its boundary gets no width', () => {
    const { h, boundary, placed } = mountDropdown(10, 100);
    boundary.rect = { ...boundary.rect, left: 800, right: 600 };
    fakeWindow.dispatchEvent(new Event('resize'));
    assert.equal(placed().maxWidth, '0px');
    h.unmount();
  });

  test('nothing is placed while closed or not rendered', () => {
    const { h, menu } = mountDropdown(300, 300);
    h.rerender(false);
    menu.dataset['side'] = 'kept';
    fakeWindow.dispatchEvent(new Event('resize'));
    assert.equal(menu.dataset['side'], 'kept');
    h.unmount();
    const empty = renderHook(() =>
      useDropdownPlacement({ current: null }, true, null)
    );
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
    empty.unmount();
    const closed = renderHook(() =>
      useDropdownPlacement(refTo(menu), false, null)
    );
    assert.equal(menu.dataset['side'], 'kept');
    closed.unmount();
  });

  test('it follows page scrolling, not its own, until it closes', () => {
    const { h, menu, anchor, placed } = mountDropdown(300, 300);
    assert.equal(placed().maxHeight, '300px');
    assert.equal(menu.dataset['side'], 'above');
    anchor.rect = { ...anchor.rect, top: 100, bottom: 140 };
    const ownScroll = new Event('scroll');
    Object.defineProperty(ownScroll, 'target', { value: menu });
    fakeWindow.dispatchEvent(ownScroll);
    assert.equal(menu.dataset['side'], 'above');
    const pageScroll = new Event('scroll');
    Object.defineProperty(pageScroll, 'target', { value: anchor });
    fakeWindow.dispatchEvent(pageScroll);
    assert.equal(menu.dataset['side'], 'below');
    anchor.rect = { ...anchor.rect, top: 500, bottom: 540 };
    fakeWindow.dispatchEvent(new Event('resize'));
    assert.equal(menu.dataset['side'], 'above');
    h.rerender(false);
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
    h.unmount();
  });
});

describe('buildAnalysisProps', () => {
  test('history edits reset the view before they are applied', () => {
    const calls: unknown[] = [];
    type Params = Parameters<typeof buildAnalysisProps>[0];
    const tree = {};
    const close = () => {};
    const props = buildAnalysisProps({
      fen: '8/8/8/8/8/8/8/8',
      active: true,
      rulesEnabled: false,
      onRulesChange: () => {},
      analysis: { panelId: 'panel', closing: false, mounted: true, close },
      editor: {
        tree,
        history: {
          editHistory: (action: unknown) => calls.push(action),
          restoreHistoryEdit: () => calls.push('restore'),
          canRestoreHistoryEdit: true
        }
      },
      commands: {
        resetView: () => calls.push('reset'),
        jumpToNode: () => {},
        playEngineLine: () => {}
      },
      onNotify: undefined,
      onArrows: () => {},
      appearance: {
        pieceStyle: 'cburnett',
        lightSquare: '#fff',
        darkSquare: '#000',
        flipped: true
      }
    } as unknown as Params);
    const { history } = props;
    assert.ok(history);
    const action = { type: 'delete' } as unknown as Parameters<
      typeof history.onEdit
    >[0];
    history.onEdit(action);
    history.onRestore();
    assert.deepStrictEqual(calls, ['reset', action, 'reset', 'restore']);
    assert.equal(history.tree, tree);
    assert.equal(history.canRestore, true);
    assert.equal(props.id, 'panel');
    assert.equal(props.entering, true);
    assert.equal(props.onClose, close);
    assert.equal(props.flipped, true);
  });
});
