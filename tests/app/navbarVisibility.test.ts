import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h, createRef } from 'react';

import { useNavbarVisibility } from '@/app/layout/Navbar/hooks/useNavbarVisibility';
import { NAVBAR_PINNED_CLASS } from '@/ui/layout/layoutClasses';

import { cleanup, render, screen } from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

const navRef = createRef<HTMLElement>();

function Bar({ menuOpen }: { menuOpen: boolean }) {
  useNavbarVisibility(menuOpen, navRef);
  return h('nav', { ref: navRef }, h('button', null, 'Home'));
}

const hidden = () => screen.getByRole('navigation').getAttribute('data-hidden');

function scrollTo(position: number) {
  stubProperty(window, 'scrollY', position);
  window.dispatchEvent(new Event('scroll'));
  return hidden();
}

describe('navigation bar while scrolling', () => {
  beforeEach(() => stubProperty(window, 'scrollY', 0));
  afterEach(() => {
    cleanup();
    restoreStubs();
    document.documentElement.classList.remove(
      'modal-open',
      NAVBAR_PINNED_CLASS
    );
  });

  test('hides after five pixels down and returns after five pixels up', () => {
    render(h(Bar, { menuOpen: false }));
    assert.equal(hidden(), 'false');
    assert.equal(scrollTo(4), 'false');
    assert.equal(scrollTo(5), 'true');
    assert.equal(scrollTo(100), 'true');
    assert.equal(scrollTo(96), 'true');
    assert.equal(scrollTo(95), 'false');
    assert.equal(scrollTo(99), 'false');
    assert.equal(scrollTo(100), 'true');
  });

  test('is always shown at the top, also when overscrolled', () => {
    render(h(Bar, { menuOpen: false }));
    scrollTo(3);
    scrollTo(8);
    assert.equal(hidden(), 'true');
    assert.equal(scrollTo(-20), 'false');
    assert.equal(scrollTo(4), 'false');
    assert.equal(scrollTo(5), 'true');
  });

  test('ignores scrolling behind a dialog and stays when pinned', () => {
    render(h(Bar, { menuOpen: false }));
    const { classList } = document.documentElement;
    classList.add('modal-open');
    assert.equal(scrollTo(50), 'false');
    classList.remove('modal-open');
    classList.add(NAVBAR_PINNED_CLASS);
    assert.equal(scrollTo(80), 'false');
    classList.remove(NAVBAR_PINNED_CLASS);
    assert.equal(scrollTo(84), 'false');
    assert.equal(scrollTo(85), 'true');
  });

  test('opening the menu reveals it and stops following the page', () => {
    const view = render(h(Bar, { menuOpen: false }));
    assert.equal(scrollTo(50), 'true');
    view.rerender(h(Bar, { menuOpen: true }));
    assert.equal(hidden(), 'false');
    assert.equal(scrollTo(90), 'false');
  });

  test('keyboard focus inside it brings it back', () => {
    render(h(Bar, { menuOpen: false }));
    assert.equal(scrollTo(50), 'true');
    screen.getByRole('button', { name: 'Home' }).focus();
    assert.equal(hidden(), 'false');
    assert.equal(scrollTo(90), 'false');
  });
});
