import { type RefObject, useLayoutEffect } from 'react';

import { focusFirst } from '@/components/interactions/Analysis/tree/view/menuNavigation';
import { dropdownPlacement } from '@/shared/utils/dropdownPlacement';

export const MENU_EDGE = 8;
export const MENU_GAP = 4;

export function useMoveMenuPosition(
  ref: RefObject<HTMLDivElement | null>,
  trigger: HTMLElement,
  onClose: () => void
) {
  useLayoutEffect(() => {
    const menu = ref.current;
    if (!menu) return;

    const viewport = document.documentElement;
    const history = trigger.closest('[data-analysis-scroll]');
    const position = () => {
      const move = trigger.getBoundingClientRect();
      const region = history?.getBoundingClientRect();
      if (
        !trigger.isConnected ||
        move.bottom <= Math.max(0, region?.top ?? 0) ||
        move.top >= (region?.bottom ?? viewport.clientHeight)
      ) {
        onClose();
        return false;
      }
      menu.style.maxHeight = '';
      const { side, available, maxHeight } = dropdownPlacement(
        move,
        menu.offsetHeight,
        viewport.clientHeight,
        MENU_GAP
      );
      const width = menu.getBoundingClientRect().width;
      const left = Math.max(
        MENU_EDGE,
        Math.min(move.left, viewport.clientWidth - MENU_EDGE - width)
      );
      menu.style.left = `${left}px`;
      menu.style.top = `${
        side === 'below'
          ? move.bottom + MENU_GAP
          : Math.max(MENU_EDGE, move.top - MENU_GAP - maxHeight)
      }px`;
      menu.style.maxHeight = `${available}px`;
      return true;
    };

    if (!position()) return;
    focusFirst(menu);

    const onScroll = (event: Event) => {
      if (event.target instanceof Node && menu.contains(event.target)) return;
      position();
    };
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [ref, trigger, onClose]);
}
