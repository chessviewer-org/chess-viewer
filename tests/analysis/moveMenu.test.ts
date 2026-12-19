import assert from 'node:assert/strict';
import { describe, test, type TestContext } from 'node:test';

import { useMenuDismiss } from '@/modules/analysis/tree/view/hooks/useMenuDismiss';
import {
  focusFirst,
  menuItems,
  moveFocus
} from '@/modules/analysis/tree/view/menuNavigation';

import { renderHook } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';
import { stubGlobal } from '@tests/support/globals';

import { emitterDocument, trackListeners } from './engineSessionSetup';

describe('menuNavigation', () => {
  function menuWith(count: number, disabledOwner = false) {
    const doc = emitterDocument();
    stubGlobal('document', doc);
    const menu = { querySelectorAll: (_selector: string): unknown[] => items };
    const submenu = {};
    const items = Array.from({ length: count }, (_, index) => ({
      index,
      closest: (selector: string) => {
        if (selector !== '[role="menu"]') throw new Error(selector);
        return disabledOwner && index === 1 ? submenu : menu;
      },
      focus() {
        doc.activeElement = this;
      }
    }));
    return { menu: menu as unknown as HTMLElement, items, doc };
  }

  test('lists enabled menuitems and skips items owned by a nested menu', () => {
    const { menu, items } = menuWith(3, true);
    assert.deepEqual(menuItems(menu), [items[0], items[2]]);
  });

  test('queries only enabled menuitem roles', () => {
    const selectors: string[] = [];
    const menu = {
      querySelectorAll: (selector: string) => {
        selectors.push(selector);
        return [];
      }
    } as unknown as HTMLElement;
    menuItems(menu);
    assert.deepEqual(selectors, ['[role^="menuitem"]:not(:disabled)']);
  });

  test('focusFirst focuses the first item and tolerates an empty menu', () => {
    const { menu, items, doc } = menuWith(3);
    focusFirst(menu);
    assert.equal(doc.activeElement, items[0]);
    const empty = menuWith(0);
    assert.doesNotThrow(() => focusFirst(empty.menu));
    assert.equal(empty.doc.activeElement, null);
  });

  test('ArrowDown and ArrowUp wrap around the ends', () => {
    const { menu, items, doc } = menuWith(3);
    doc.activeElement = items[2];
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[0]);
    assert.equal(moveFocus(menu, 'ArrowUp'), true);
    assert.equal(doc.activeElement, items[2]);
    assert.equal(moveFocus(menu, 'ArrowUp'), true);
    assert.equal(doc.activeElement, items[1]);
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[2]);
  });

  test('a single item wraps onto itself', () => {
    const { menu, items, doc } = menuWith(1);
    doc.activeElement = items[0];
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[0]);
    assert.equal(moveFocus(menu, 'ArrowUp'), true);
    assert.equal(doc.activeElement, items[0]);
  });

  test('Home and End jump to the first and last item', () => {
    const { menu, items, doc } = menuWith(4);
    doc.activeElement = items[1];
    assert.equal(moveFocus(menu, 'End'), true);
    assert.equal(doc.activeElement, items[3]);
    assert.equal(moveFocus(menu, 'Home'), true);
    assert.equal(doc.activeElement, items[0]);
  });

  test('ArrowDown from outside the menu focuses the first item', () => {
    const { menu, items, doc } = menuWith(3);
    assert.equal(moveFocus(menu, 'ArrowDown'), true);
    assert.equal(doc.activeElement, items[0]);
  });

  test('other keys are not handled and an empty menu reports no handling', () => {
    const { menu, items, doc } = menuWith(3);
    doc.activeElement = items[1];
    for (const key of ['Enter', 'a', 'ArrowLeft', 'Tab', ''])
      assert.equal(moveFocus(menu, key), false);
    assert.equal(doc.activeElement, items[1]);
    assert.equal(moveFocus(menuWith(0).menu, 'ArrowDown'), false);
  });
});

describe('useMenuDismiss', () => {
  function setup(t: TestContext) {
    const doc = emitterDocument();
    stubGlobal('document', doc);
    const inside = {};
    const onTrigger = {};
    const outside = {};
    const menu = { contains: (node: unknown) => node === inside };
    const trigger = {
      contains: (node: unknown) => node === onTrigger
    } as unknown as HTMLElement;
    const closed: number[] = [];
    const onClose = () => closed.push(closed.length);
    const windowListeners = trackListeners(t, win);
    return {
      doc,
      inside,
      onTrigger,
      outside,
      menu,
      trigger,
      closed,
      onClose,
      windowListeners
    };
  }

  test('closes on a pointerdown outside both the menu and its trigger', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    s.doc.emit('pointerdown', { target: s.outside });
    assert.equal(s.closed.length, 1);
    hook.unmount();
  });

  test('stays open for pointerdown inside the menu or on the trigger', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    s.doc.emit('pointerdown', { target: s.inside });
    s.doc.emit('pointerdown', { target: s.onTrigger });
    assert.equal(s.closed.length, 0);
    hook.unmount();
  });

  test('closes on a pointerdown when the menu is not mounted yet', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss({ current: null }, s.trigger, s.onClose)
    );
    s.doc.emit('pointerdown', { target: s.outside });
    s.doc.emit('pointerdown', { target: s.onTrigger });
    assert.equal(s.closed.length, 1);
    hook.unmount();
  });

  test('closes when the window is resized', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    win.dispatchEvent(new Event('resize'));
    assert.equal(s.closed.length, 1);
    hook.unmount();
  });

  test('removes every listener on unmount', (t) => {
    const s = setup(t);
    const hook = renderHook(() =>
      useMenuDismiss(
        { current: s.menu as unknown as HTMLElement },
        s.trigger,
        s.onClose
      )
    );
    assert.equal(s.doc.count('pointerdown'), 1);
    hook.unmount();
    assert.equal(s.doc.count('pointerdown'), 0);
    assert.equal(s.windowListeners(), 0);
    win.dispatchEvent(new Event('resize'));
    s.doc.emit('pointerdown', { target: s.outside });
    assert.equal(s.closed.length, 0);
  });

  test('a new close callback replaces the old one without leaking listeners', (t) => {
    const s = setup(t);
    const second: string[] = [];
    const hook = renderHook(
      (p: { onClose: () => void }) =>
        useMenuDismiss(
          { current: s.menu as unknown as HTMLElement },
          s.trigger,
          p.onClose
        ),
      { onClose: s.onClose }
    );
    hook.rerender({ onClose: () => second.push('closed') });
    assert.equal(s.doc.count('pointerdown'), 1);
    s.doc.emit('pointerdown', { target: s.outside });
    win.dispatchEvent(new Event('resize'));
    assert.equal(s.closed.length, 0);
    assert.deepEqual(second, ['closed', 'closed']);
    hook.unmount();
    assert.equal(s.windowListeners(), 0);
  });
});
