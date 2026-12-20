import { type RefObject, useLayoutEffect } from 'react';

import {
  DROPDOWN_EDGE,
  dropdownPlacement
} from '@/lib/platform/dropdownPlacement';

export function useDropdownPlacement(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  contentKey: unknown,
  boundaryRef?: RefObject<HTMLElement | null>
) {
  useLayoutEffect(() => {
    const element = ref.current;
    const anchor = element?.parentElement;
    if (!open || !element || !anchor) return undefined;
    const place = () => {
      const anchorRect = anchor.getBoundingClientRect();
      const viewport = document.documentElement;
      const boundary = boundaryRef?.current?.getBoundingClientRect();
      if (boundary) {
        const left = Math.max(boundary.left, DROPDOWN_EDGE);
        const right = Math.min(
          boundary.right,
          viewport.clientWidth - DROPDOWN_EDGE
        );
        const rtl = getComputedStyle(anchor).direction === 'rtl';
        const startSpace = rtl
          ? anchorRect.right - left
          : right - anchorRect.left;
        const endSpace = rtl
          ? right - anchorRect.left
          : anchorRect.right - left;
        element.style.maxWidth = '';
        const alignEnd =
          element.offsetWidth > startSpace && endSpace > startSpace;
        element.dataset['align'] = alignEnd ? 'end' : 'start';
        element.style.maxWidth = `${Math.max(0, alignEnd ? endSpace : startSpace)}px`;
      }
      element.style.maxHeight = '';
      const { side, maxHeight } = dropdownPlacement(
        anchorRect,
        element.offsetHeight,
        viewport.clientHeight
      );
      element.dataset['side'] = side;
      element.style.maxHeight = `${maxHeight}px`;
    };
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && element.contains(event.target))
        return;
      place();
    };
    place();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', place);
    };
  }, [ref, open, contentKey, boundaryRef]);
}
