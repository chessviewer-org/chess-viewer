import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement, type ReactNode } from 'react';

import { AuthContext, type AuthContextValue } from '@/auth/core/context';
import { useAuth } from '@/auth/core/hooks/useAuth';
import { useResponsiveGrid } from '@/components/features/ColorPicker/components/hooks/useResponsiveGrid';
import {
  BUILT_IN_TILES,
  customTile,
  findDuplicatePair,
  isSameColors,
  nextCustomName
} from '@/components/features/ColorPicker/components/themeTiles';
import { buildAnalysisProps } from '@/components/interactions/Editor/hooks/analysisProps';
import { useNavbarState } from '@/components/layout/Navbar/hooks/useNavbarState';
import { useSectionsMenu } from '@/components/layout/Navbar/hooks/useSectionsMenu';
import { usePageTab } from '@/components/layout/Sidebar/hooks/usePageTab';
import type { PageTabGroup } from '@/components/layout/Sidebar/PageTabs';
import { docHref } from '@/pages/DocsPage/utils/docHref';
import type { LatexProjectActions } from '@/pages/LatexPage/hooks/useLatexProject';
import { useStudioHistoryKeys } from '@/pages/LatexPage/hooks/useStudioHistoryKeys';
import { useDropdownPlacement } from '@/shared/hooks/useDropdownPlacement';
import { useElementWidth } from '@/shared/hooks/useElementWidth';
import {
  sectionPanelId,
  sectionTabId
} from '@/shared/ui/SectionTabs/sectionIds';
import { loadAnalyticsBeacon } from '@/shared/utils/analytics';

import { actAsync, actSync, renderHook, renderHookWithin } from './support/dom';
import { restoreStubs, stubGlobal, stubProperty } from './support/globals';
import {
  asElement,
  fakeDocument,
  FakeElement,
  fakeWindow,
  keyEvent,
  media,
  refTo,
  resetEnv
} from './support/uiStateEnv';

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observed: unknown[] = [];
  disconnected = false;
  private readonly callback: (entries: unknown[]) => void;

  constructor(callback: (entries: unknown[]) => void) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(element: unknown): void {
    this.observed.push(element);
  }

  disconnect(): void {
    this.disconnected = true;
  }

  resize(width: number): void {
    actSync(() => this.callback([{ contentRect: { width } }]));
  }
}

function onlyObserver(): FakeResizeObserver {
  assert.equal(FakeResizeObserver.instances.length, 1);
  return FakeResizeObserver.instances[0] as FakeResizeObserver;
}

const page = { pathname: '/', search: '', hash: '' };
let navigations: string[] = [];

function visit(type: 'pushState' | 'replaceState', url: string): void {
  const next = new URL(url, 'https://chessviewer.test');
  page.pathname = next.pathname;
  page.search = next.search;
  page.hash = next.hash;
  navigations.push(`${type} ${url}`);
  globalThis.dispatchEvent(new Event(type));
}

beforeEach(() => {
  resetEnv();
  Object.assign(page, { pathname: '/', search: '', hash: '' });
  navigations = [];
  FakeResizeObserver.instances = [];
  const history = {
    pushState: (_state: unknown, _title: string, url: string) =>
      visit('pushState', url),
    replaceState: (_state: unknown, _title: string, url: string) =>
      visit('replaceState', url)
  };
  stubGlobal('ResizeObserver', FakeResizeObserver);
  stubGlobal('Element', FakeElement);
  stubGlobal('Node', FakeElement);
  stubGlobal('location', page);
  stubGlobal('history', history);
  stubProperty(fakeWindow, 'location' as never, page as never);
  stubProperty(fakeWindow, 'history' as never, history as never);
});

afterEach(restoreStubs);

function sizedElement(width: number): FakeElement {
  const element = new FakeElement('div');
  element.rect = { ...element.rect, width };
  return element;
}

describe('link and id helpers', () => {
  test('the overview chapter is the docs root and others are tabs', () => {
    assert.equal(docHref('overview'), '/docs');
    assert.equal(docHref('latex'), '/docs?tab=latex');
  });

  test('a section tab and its panel get distinct related ids', () => {
    assert.equal(sectionTabId('export', 'size'), 'export-size');
    assert.equal(sectionPanelId('export', 'size'), 'export-size-panel');
  });
});

describe('loadAnalyticsBeacon', () => {
  function stubHead() {
    const head = new FakeElement('head');
    stubProperty(
      head,
      'appendChild' as never,
      ((child: FakeElement) => head.append(child)) as never
    );
    stubProperty(fakeDocument, 'head' as never, head as never);
    stubProperty(
      fakeDocument,
      'createElement' as never,
      ((tag: string) => new FakeElement(tag)) as never
    );
    stubProperty(
      fakeDocument,
      'getElementById' as never,
      ((id: string) =>
        head.children.find((child) => Reflect.get(child, 'id') === id) ??
        null) as never
    );
    return head;
  }
  const env = Reflect.get(globalThis, '__VITE_TEST_ENV__') as object;

  test('nothing loads without a token', () => {
    const head = stubHead();
    loadAnalyticsBeacon();
    assert.equal(head.children.length, 0);
  });

  test('the beacon is added once with its token', () => {
    const head = stubHead();
    stubProperty(env, 'VITE_CF_BEACON_TOKEN', 'token-1');
    loadAnalyticsBeacon();
    loadAnalyticsBeacon();
    assert.equal(head.children.length, 1);
    const script = head.children[0] as FakeElement;
    assert.equal(script.tagName, 'SCRIPT');
    assert.equal(
      Reflect.get(script, 'src'),
      'https://static.cloudflareinsights.com/beacon.min.js'
    );
    assert.equal(Reflect.get(script, 'defer'), true);
    assert.equal(script.getAttribute('data-cf-beacon'), '{"token":"token-1"}');
  });
});

describe('useElementWidth', () => {
  test('follows the rounded width and ignores a collapsed element', () => {
    const element = sizedElement(320.6);
    const ref = refTo(element);
    const h = renderHook(() => useElementWidth(ref));
    assert.equal(h.current, 321);
    const observer = onlyObserver();
    assert.deepStrictEqual(observer.observed, [element]);
    observer.resize(400.2);
    assert.equal(h.current, 400);
    observer.resize(0);
    assert.equal(h.current, 400);
    h.unmount();
    assert.equal(observer.disconnected, true);
  });

  test('stays at zero without an element', () => {
    const ref = refTo(null);
    const h = renderHook(() => useElementWidth(ref));
    assert.equal(h.current, 0);
    assert.equal(FakeResizeObserver.instances.length, 0);
    h.unmount();
  });
});

describe('useResponsiveGrid', () => {
  test('fits columns between five and ten and drops a row when narrow', () => {
    stubProperty(fakeDocument, 'querySelector' as never, (() => null) as never);
    const ref = refTo(sizedElement(480));
    const h = renderHook(() => useResponsiveGrid(ref, undefined));
    assert.deepStrictEqual(h.current, { cols: 7, rows: 4 });
    const observer = onlyObserver();
    observer.resize(479);
    assert.deepStrictEqual(h.current, { cols: 7, rows: 3 });
    observer.resize(100);
    assert.deepStrictEqual(h.current, { cols: 5, rows: 3 });
    observer.resize(2000);
    assert.deepStrictEqual(h.current, { cols: 10, rows: 4 });
    h.unmount();
    assert.equal(observer.disconnected, true);
  });

  test('starts from the open picker width and respects the row limit', () => {
    const selectors: string[] = [];
    stubProperty(
      fakeDocument,
      'querySelector' as never,
      ((selector: string) => {
        selectors.push(selector);
        return sizedElement(608);
      }) as never
    );
    const ref = refTo(null);
    const h = renderHook(() => useResponsiveGrid(ref, 2));
    assert.deepStrictEqual(h.current, { cols: 10, rows: 2 });
    assert.deepStrictEqual(selectors, ['.pickerContainer']);
    h.unmount();
  });
});

describe('theme tiles', () => {
  const custom = { id: 7, name: 'Mine', light: '#ABCDEF', dark: '#012345' };

  test('a saved preset keeps its id and cannot collide with a built-in key', () => {
    assert.deepStrictEqual(customTile(custom), {
      key: 'c-7',
      name: 'Mine',
      light: '#ABCDEF',
      dark: '#012345',
      custom: 7
    });
    assert.equal(
      BUILT_IN_TILES.every((tile) => tile.key.startsWith('b-')),
      true
    );
  });

  test('duplicates are found by both colours regardless of case', () => {
    const builtIn = BUILT_IN_TILES[0];
    assert.ok(builtIn);
    assert.equal(
      findDuplicatePair(
        builtIn.light.toUpperCase(),
        builtIn.dark.toUpperCase(),
        []
      ),
      builtIn
    );
    assert.equal(findDuplicatePair('#abcdef', '#012345', [custom]), custom);
    assert.equal(findDuplicatePair('#abcdef', '#012346', [custom]), undefined);
    assert.equal(isSameColors(custom, '#abcdef', '#012345'), true);
    assert.equal(isSameColors(custom, '#abcdee', '#012345'), false);
  });

  test('a new preset name skips the ones already used', () => {
    assert.equal(nextCustomName([]), 'Custom 1');
    assert.equal(
      nextCustomName([custom, { ...custom, name: 'CUSTOM 3' }]),
      'Custom 4'
    );
  });
});

describe('useStudioHistoryKeys', () => {
  function mountKeys() {
    const calls: string[] = [];
    const actions = {
      undo: () => calls.push('undo'),
      redo: () => calls.push('redo')
    } as unknown as LatexProjectActions;
    const h = renderHook(() => useStudioHistoryKeys(actions));
    const press = (...args: Parameters<typeof keyEvent>) => {
      const event = keyEvent(...args);
      fakeWindow.dispatchEvent(event);
      return event.defaultPrevented;
    };
    return { calls, h, press };
  }

  test('undo and redo work with Control and Command', () => {
    const { calls, h, press } = mountKeys();
    assert.equal(press('z', { ctrlKey: true }), true);
    assert.equal(press('Z', { metaKey: true, shiftKey: true }), true);
    assert.equal(press('y', { ctrlKey: true }), true);
    assert.deepStrictEqual(calls, ['undo', 'redo', 'redo']);
    h.unmount();
    assert.equal(press('z', { ctrlKey: true }), false);
    assert.equal(calls.length, 3);
  });

  test('other shortcuts, composition and open dialogs are left alone', () => {
    const { calls, h, press } = mountKeys();
    const inDialog = new FakeElement('input');
    stubProperty(inDialog, 'closest', ((selector: string) =>
      selector === '[role="dialog"]' ? inDialog : null) as never);
    assert.equal(press('z'), false);
    assert.equal(press('a', { ctrlKey: true }), false);
    assert.equal(press('z', { ctrlKey: true, altKey: true }), false);
    assert.equal(press('z', { ctrlKey: true, isComposing: true }), false);
    assert.equal(press('z', { ctrlKey: true, target: inDialog }), false);
    assert.deepStrictEqual(calls, []);
    h.unmount();
  });
});

describe('useNavbarState', () => {
  function mountNavbar() {
    let signOuts = 0;
    const auth = {
      isAuthenticated: true,
      signOut: () => {
        signOuts++;
        return Promise.resolve();
      }
    } as unknown as AuthContextValue;
    const Wrapper = ({ children }: { children: ReactNode }) =>
      createElement(AuthContext.Provider, { value: auth }, children);
    const h = renderHookWithin(Wrapper, useNavbarState);
    return { h, signOuts: () => signOuts };
  }

  test('useAuth refuses to run outside its provider', () => {
    assert.throws(() => renderHook(useAuth), {
      message: 'useAuth must be used within an AuthProvider'
    });
  });

  test('the logo closes the account menu and goes home', () => {
    page.pathname = '/settings';
    const { h } = mountNavbar();
    assert.equal(h.current.isAuthenticated, true);
    actSync(() => h.current.setIsAccountOpen(true));
    assert.equal(h.current.isAccountOpen, true);
    actSync(() => h.current.handleLogoClick());
    assert.equal(h.current.isAccountOpen, false);
    assert.deepStrictEqual(navigations, ['pushState /']);
    h.unmount();
  });

  test('navigation and signing out both close the account menu', async () => {
    const { h, signOuts } = mountNavbar();
    actSync(() => h.current.setIsAccountOpen(true));
    actSync(() => visit('pushState', '/docs'));
    assert.equal(h.current.isAccountOpen, false);
    actSync(() => h.current.setIsAccountOpen(true));
    await actAsync(() => h.current.handleSignOut());
    assert.equal(h.current.isAccountOpen, false);
    assert.equal(signOuts(), 1);
    h.unmount();
  });
});

describe('useSectionsMenu', () => {
  function openMenu() {
    const toggle = new FakeElement('button');
    const panel = new FakeElement('div');
    const first = new FakeElement('a');
    const second = new FakeElement('a');
    const donate = new FakeElement('a');
    panel.append(first);
    panel.append(second);
    const h = renderHook(useSectionsMenu);
    h.current.toggleRef.current = asElement(toggle);
    h.current.panelRef.current = asElement(panel);
    h.current.donateRef.current = asElement(donate);
    actSync(() => h.current.setOpen(true));
    const press = (...args: Parameters<typeof keyEvent>) =>
      actSync(() => void fakeWindow.dispatchEvent(keyEvent(...args)));
    return { h, press, toggle, first, second, donate };
  }

  test('focus enters the panel and Tab cycles inside the menu', () => {
    const { h, press, toggle, first, second, donate } = openMenu();
    assert.equal(fakeDocument.activeElement, first);
    for (const expected of [second, donate, toggle, first]) {
      press('Tab');
      assert.equal(fakeDocument.activeElement, expected);
    }
    for (const expected of [toggle, donate]) {
      press('Tab', { shiftKey: true });
      assert.equal(fakeDocument.activeElement, expected);
    }
    h.unmount();
    assert.deepStrictEqual(fakeWindow.activeListeners(), []);
  });

  test('Escape closes the menu and returns focus to its button', () => {
    const { h, press, toggle } = openMenu();
    press('Escape');
    assert.equal(h.current.open, false);
    assert.equal(fakeDocument.activeElement, toggle);
    h.unmount();
  });

  test('navigation and the desktop breakpoint close the menu', () => {
    const { h } = openMenu();
    actSync(() => visit('pushState', '/about'));
    assert.equal(h.current.open, false);
    actSync(() => h.current.setOpen(true));
    actSync(() => media.set('(min-width: 800px)', true));
    assert.equal(h.current.open, false);
    h.unmount();
    assert.equal(media.listenerCount('(min-width: 800px)'), 0);
  });
});

describe('usePageTab', () => {
  const icon = (() => null) as unknown as NonNullable<PageTabGroup['icon']>;
  const groups: PageTabGroup[] = [
    { items: [{ id: 'general', label: 'General', icon }] },
    { items: [{ id: 'account', label: 'Account', icon }] }
  ];

  test('a valid tab in the address is opened without rewriting it', () => {
    Object.assign(page, { pathname: '/settings', search: '?tab=account' });
    const h = renderHook(() => usePageTab(groups, 'general'));
    assert.equal(h.current.activeTab, 'account');
    assert.deepStrictEqual(navigations, []);
    h.unmount();
  });

  test('an unknown tab is replaced, but only once the tabs are known', () => {
    Object.assign(page, { pathname: '/settings', search: '?tab=nope' });
    const h = renderHook(
      (pending: boolean) => usePageTab(groups, 'general', { pending }),
      true as boolean
    );
    assert.equal(h.current.activeTab, 'general');
    assert.deepStrictEqual(navigations, []);
    h.rerender(false);
    assert.equal(h.current.activeTab, 'general');
    assert.deepStrictEqual(navigations, ['replaceState /settings?tab=general']);
    h.unmount();
  });

  test('selecting a tab updates the address and scrolls only when asked', () => {
    page.pathname = '/settings';
    const h = renderHook(
      (scrollToTop: boolean) => usePageTab(groups, 'general', { scrollToTop }),
      false as boolean
    );
    actSync(() => h.current.selectTab('account'));
    assert.equal(h.current.activeTab, 'account');
    assert.deepStrictEqual(fakeWindow.scrollToCalls, []);
    h.rerender(true);
    actSync(() => h.current.selectTab('general'));
    assert.equal(h.current.activeTab, 'general');
    assert.deepStrictEqual(fakeWindow.scrollToCalls, [[0, 0]]);
    assert.deepStrictEqual(navigations, [
      'pushState /settings?tab=account',
      'pushState /settings?tab=general'
    ]);
    h.unmount();
  });

  test('Escape leaves the page for the home board', () => {
    page.pathname = '/settings';
    const h = renderHook(() => usePageTab(groups, 'general'));
    actSync(() => void fakeWindow.dispatchEvent(keyEvent('Escape')));
    assert.deepStrictEqual(navigations, ['pushState /']);
    h.unmount();
  });
});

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
    stubProperty(menu, 'parentElement' as never, anchor as never);
    const boundary = new FakeElement('main');
    boundary.rect = { ...boundary.rect, left: 0, right: 1000 };
    const root = fakeDocument.documentElement;
    root.clientWidth = 1000;
    stubProperty(root, 'clientHeight' as never, 800 as never);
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
    return { h, menu, anchor, placed };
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

  test('it follows page scrolling, not its own, until it closes', () => {
    const { h, menu, anchor, placed } = mountDropdown(300, 300);
    assert.equal(placed().maxHeight, '300px');
    assert.equal(menu.dataset['side'], 'above');
    anchor.rect = { ...anchor.rect, top: 100, bottom: 140 };
    const ownScroll = new Event('scroll');
    Object.defineProperty(ownScroll, 'target', { value: menu });
    fakeWindow.dispatchEvent(ownScroll);
    assert.equal(menu.dataset['side'], 'above');
    fakeWindow.dispatchEvent(new Event('scroll'));
    assert.equal(menu.dataset['side'], 'below');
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
