import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { moveFocus } from '@/lib/platform/menuNavigation';

import { useOutsideClick } from './useDOM';
import { useDropdownPlacement } from './useDropdownPlacement';

interface MenuButtonOptions {
  itemCount: number;
  boundaryRef?: RefObject<HTMLElement | null>;
  disabled?: boolean;
}

export function useMenuButton({
  itemCount,
  boundaryRef,
  disabled = false
}: MenuButtonOptions) {
  const menuId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [entry, setEntry] = useState<'Home' | 'End' | null>(null);
  const open = !disabled && entry !== null;

  useOutsideClick(hostRef, () => setEntry(null), open);
  useDropdownPlacement(dropdownRef, open, itemCount, boundaryRef);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (entry && menu && !moveFocus(menu, entry)) menu.focus();
  }, [entry]);

  const close = () => {
    setEntry(null);
    triggerRef.current?.focus();
  };

  return {
    open,
    close,
    dropdownRef,
    host: {
      ref: hostRef,
      'data-open': open,
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setEntry(null);
      }
    },
    trigger: {
      ref: triggerRef,
      'aria-haspopup': 'menu' as const,
      'aria-expanded': open,
      'aria-controls': open ? menuId : undefined,
      disabled,
      onClick: () => setEntry(open ? null : 'Home'),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        setEntry(event.key === 'ArrowDown' ? 'Home' : 'End');
      }
    },
    menu: {
      ref: menuRef,
      id: menuId,
      role: 'menu' as const,
      tabIndex: -1,
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        if (menuRef.current && moveFocus(menuRef.current, event.key))
          event.preventDefault();
      }
    }
  };
}
