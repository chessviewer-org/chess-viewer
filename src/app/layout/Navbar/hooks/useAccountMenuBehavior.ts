import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { useOutsideClick } from '@/lib/hooks/useDom';
import { useValueChange } from '@/lib/hooks/useValueChange';

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"]';

interface Params {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  accountRef: RefObject<HTMLDivElement | null>;
}

export function useAccountMenuBehavior({
  isOpen,
  onOpenChange,
  accountRef
}: Params) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const keyboardEntry = useRef<'first' | 'last' | null>(null);

  const [languagesOpen, setLanguagesOpen] = useState(false);
  const shownLanguages = useRef(false);

  useValueChange(isOpen, () => {
    if (!isOpen) setLanguagesOpen(false);
  });

  useLayoutEffect(() => {
    if (shownLanguages.current === languagesOpen) return;
    shownLanguages.current = languagesOpen;
    if (!isOpen) return;
    panelRef.current
      ?.querySelector<HTMLElement>(
        languagesOpen ? '[aria-checked="true"]' : '[data-languages-item]'
      )
      ?.focus();
  }, [isOpen, languagesOpen]);

  const menuItems = useCallback(
    () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []
      ),
    []
  );
  const focusEdge = useCallback(
    (edge: 'first' | 'last') => {
      const items = menuItems();
      (edge === 'last' ? items.at(-1) : items[0])?.focus();
    },
    [menuItems]
  );

  useLayoutEffect(() => {
    if (!isOpen || !keyboardEntry.current) return;
    focusEdge(keyboardEntry.current);
    keyboardEntry.current = null;
  }, [isOpen, focusEdge]);

  useOutsideClick(
    [accountRef, panelRef],
    (event) => {
      onOpenChange(false);
      if (event.type === 'keydown') {
        event.preventDefault();
        event.stopPropagation();
        buttonRef.current?.focus();
      }
    },
    isOpen
  );

  useEffect(() => {
    if (!isOpen) return;
    const onFocus = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (
        !accountRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      )
        onOpenChange(false);
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, [isOpen, onOpenChange, accountRef]);

  const onButtonKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      onOpenChange(false);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const edge = event.key === 'ArrowUp' ? 'last' : 'first';
    if (isOpen) focusEdge(edge);
    else {
      keyboardEntry.current = edge;
      onOpenChange(true);
    }
  };

  const onPanelKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onOpenChange(false);
      buttonRef.current?.focus();
      return;
    }
    const items = menuItems();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const targets: Record<string, number> = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1
    };
    const next = targets[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items[next]?.focus();
    } else if (
      event.key === ' ' &&
      document.activeElement instanceof HTMLAnchorElement
    ) {
      event.preventDefault();
      document.activeElement.click();
    }
  };

  return {
    buttonRef,
    panelRef,
    languagesOpen,
    setLanguagesOpen,
    onButtonKeyDown,
    onPanelKeyDown
  };
}
