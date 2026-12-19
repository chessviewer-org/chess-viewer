import { type RefObject, useLayoutEffect } from 'react';
import { useLocation } from 'wouter';

import { NAVBAR_PINNED_CLASS } from '@/ui/layout/layoutClasses';

const SCROLL_THRESHOLD = 5;

export function useNavbarVisibility(
  menuOpen: boolean,
  navRef: RefObject<HTMLElement | null>
): void {
  const [location] = useLocation();

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const setHidden = (hidden: boolean) => {
      const value = String(hidden);
      if (nav.dataset['hidden'] !== value) nav.dataset['hidden'] = value;
    };
    setHidden(false);
    if (menuOpen) return;

    const scrollPosition = () => Math.max(0, window.scrollY);
    let scrollAnchor = scrollPosition();
    const update = () => {
      const { classList } = document.documentElement;
      if (classList.contains('modal-open')) return;
      const position = scrollPosition();
      const active = document.activeElement;
      const keyboardFocused =
        active?.matches(':focus-visible') && nav.contains(active);
      if (
        position === 0 ||
        keyboardFocused ||
        classList.contains(NAVBAR_PINNED_CLASS)
      ) {
        scrollAnchor = position;
        setHidden(false);
      } else if (nav.dataset['hidden'] === 'true') {
        scrollAnchor = Math.max(scrollAnchor, position);
        if (scrollAnchor - position >= SCROLL_THRESHOLD) {
          scrollAnchor = position;
          setHidden(false);
        }
      } else {
        scrollAnchor = Math.min(scrollAnchor, position);
        if (position - scrollAnchor >= SCROLL_THRESHOLD) {
          scrollAnchor = position;
          setHidden(true);
        }
      }
    };
    const revealForKeyboard = (event: FocusEvent) => {
      if (
        event.target instanceof Element &&
        event.target.matches(':focus-visible')
      ) {
        scrollAnchor = scrollPosition();
        setHidden(false);
      }
    };

    // Nested textareas and menus must not change the navigation state.
    window.addEventListener('scroll', update, { passive: true });
    nav.addEventListener('focusin', revealForKeyboard);
    return () => {
      window.removeEventListener('scroll', update);
      nav.removeEventListener('focusin', revealForKeyboard);
    };
  }, [menuOpen, location, navRef]);
}
