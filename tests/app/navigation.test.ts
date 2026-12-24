import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createElement, type ReactNode } from 'react';

import { useNavbarState } from '@/app/layout/Navbar/hooks/useNavbarState';
import { useSectionsMenu } from '@/app/layout/Navbar/hooks/useSectionsMenu';
import {
  AuthContext,
  type AuthContextValue
} from '@/modules/auth/core/context';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { usePageTab } from '@/ui/layout/Sidebar/hooks/usePageTab';
import type { PageTabGroup } from '@/ui/layout/Sidebar/PageTabs';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';
import { useStudioHistoryKeys } from '@/views/latex/hooks/useStudioHistoryKeys';

import {
  actAsync,
  actSync,
  renderHook,
  renderHookWithin
} from '@tests/support/dom';
import { stubProperty } from '@tests/support/globals';
import {
  asElement,
  fakeDocument,
  FakeElement,
  fakeWindow,
  keyEvent,
  media
} from '@tests/support/uiStateEnv';

import { navigations, page, visit } from './layoutSetup';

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
    const press = (...args: Parameters<typeof keyEvent>) => {
      const event = keyEvent(...args);
      actSync(() => void fakeDocument.dispatchEvent(event));
      assert.equal(event.defaultPrevented, true);
    };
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
    assert.deepStrictEqual(fakeDocument.activeListeners(), []);
  });

  test('Escape closes the menu before the page can react to it', () => {
    const { h, toggle } = openMenu();
    const escape = keyEvent('Escape');
    actSync(() => void fakeDocument.dispatchEvent(escape));
    assert.equal(escape.defaultPrevented, true);
    assert.equal(h.current.open, false);
    assert.equal(fakeDocument.activeElement, toggle);
    h.unmount();
  });

  test('the page behind the open menu does not scroll', () => {
    const { h } = openMenu();
    const locked = () => document.body.classList.contains('modal-open');
    assert.equal(locked(), true);
    actSync(() => h.current.setOpen(false));
    assert.equal(locked(), false);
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

  test('without options it corrects the address, stays put and does not animate', () => {
    Object.assign(page, { pathname: '/settings', search: '?tab=nope' });
    let animated = 0;
    stubProperty(fakeDocument, 'startViewTransition', ((update: () => void) => {
      animated++;
      update();
    }) as never);
    const h = renderHook(
      (transition: boolean | undefined) =>
        usePageTab(
          groups,
          'general',
          transition === undefined ? undefined : { transition }
        ),
      undefined as boolean | undefined
    );
    assert.deepStrictEqual(navigations, ['replaceState /settings?tab=general']);
    actSync(() => h.current.selectTab('account'));
    assert.equal(animated, 0);
    assert.deepStrictEqual(fakeWindow.scrollToCalls, []);
    h.rerender(true);
    h.current.selectTab('general');
    assert.equal(animated, 1);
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
