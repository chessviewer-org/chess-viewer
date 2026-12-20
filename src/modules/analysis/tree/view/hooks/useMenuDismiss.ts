import { type RefObject, useEffect } from 'react';

export function useMenuDismiss(
  ref: RefObject<HTMLElement | null>,
  trigger: HTMLElement,
  onClose: () => void
) {
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !trigger.contains(target))
        onClose();
    };
    const dismiss = () => onClose();
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', dismiss);
    };
  }, [ref, trigger, onClose]);
}
