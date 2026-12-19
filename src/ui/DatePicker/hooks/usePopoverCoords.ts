import { type RefObject, useLayoutEffect, useState } from 'react';

const VIEWPORT_MARGIN = 8;

interface PopoverCoords {
  top: number;
  left: number;
}

function computeCoords(
  trigger: HTMLElement,
  popover: HTMLElement,
  align: 'left' | 'right'
): PopoverCoords {
  const triggerRect = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;

  const preferred =
    align === 'right' ? triggerRect.right - width : triggerRect.left;
  const left = Math.min(
    Math.max(preferred, VIEWPORT_MARGIN),
    window.innerWidth - width - VIEWPORT_MARGIN
  );
  const top = Math.max(
    VIEWPORT_MARGIN,
    Math.min(
      triggerRect.bottom + VIEWPORT_MARGIN,
      window.innerHeight - height - VIEWPORT_MARGIN
    )
  );

  return { top, left };
}

export function usePopoverCoords(
  isOpen: boolean,
  align: 'left' | 'right',
  triggerRef: RefObject<HTMLElement | null>,
  popoverRef: RefObject<HTMLElement | null>
) {
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const trigger = triggerRef.current;
      const popover = popoverRef.current;
      if (trigger && popover) setCoords(computeCoords(trigger, popover, align));
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen, align, triggerRef, popoverRef]);

  return isOpen ? coords : null;
}
