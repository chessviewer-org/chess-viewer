import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { useLatestRef } from './useLatestRef';

export function useOutsideClick(
  ref:
    | React.RefObject<HTMLElement | null>
    | React.RefObject<HTMLElement | null>[],
  handler: (event: MouseEvent | TouchEvent | KeyboardEvent) => void,
  enabled: boolean = true
): void {
  const handlerRef = useLatestRef(handler);
  const refsRef = useLatestRef(Array.isArray(ref) ? ref : [ref]);

  useEffect(() => {
    if (!enabled) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent): void => {
      const target = event.target as Node;
      const isInside = refsRef.current.some((r) => r.current?.contains(target));
      if (!isInside) handlerRef.current(event);
    };

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      handlerRef.current(event);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [enabled, handlerRef, refsRef]);
}

export function useCopyToClipboard(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);

  const copy = (text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  };

  return [copied, copy];
}

export function useScrollLock(isLocked: boolean): void {
  const scrollYRef = useRef(0);

  useLayoutEffect(() => {
    if (!isLocked) return;

    scrollYRef.current = window.scrollY;
    const root = document.documentElement;
    const previousGutter = root.style.scrollbarGutter;
    const previousWidth = root.style.getPropertyValue('--shell-viewport-width');
    const viewportWidth = root.offsetWidth;
    root.style.setProperty('--shell-viewport-width', `${viewportWidth}px`);
    if (window.innerWidth > root.clientWidth)
      root.style.scrollbarGutter = 'stable';
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollYRef.current}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const preventScroll = (e: Event) => {
      e.preventDefault();
    };
    document.addEventListener('touchmove', preventScroll, { passive: false });
    document.addEventListener('wheel', preventScroll, { passive: false });

    return () => {
      document.removeEventListener('touchmove', preventScroll);
      document.removeEventListener('wheel', preventScroll);
      document.documentElement.classList.remove('modal-open');
      document.body.classList.remove('modal-open');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      root.style.scrollbarGutter = previousGutter;
      if (previousWidth)
        root.style.setProperty('--shell-viewport-width', previousWidth);
      else root.style.removeProperty('--shell-viewport-width');
      window.scrollTo(0, scrollYRef.current);
    };
  }, [isLocked]);
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  isActive: boolean
): void {
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!isActive) return;

    const container = ref.current;
    if (!container) return;

    previouslyFocused.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const getFocusable = (): HTMLElement[] =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));

    const focusable = getFocusable();
    if (focusable[0]) {
      focusable[0].focus();
    } else {
      container.focus();
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return;

      const elements = getFocusable();
      if (elements.length === 0) {
        event.preventDefault();
        return;
      }

      const first = elements[0];
      const last = elements.at(-1);
      const active = document.activeElement;

      if (!first || !last) return;

      if (event.shiftKey) {
        if (active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus();
    };
  }, [ref, isActive]);
}

export function useDialogEscape(
  ref: RefObject<HTMLElement | null>,
  isActive: boolean,
  onClose: (() => void) | undefined
): void {
  useEffect(() => {
    const dialog = ref.current;
    if (!isActive || !dialog) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented)
        return;
      event.preventDefault();
      event.stopPropagation();
      onClose?.();
    };
    dialog.addEventListener('keydown', closeOnEscape);
    return () => dialog.removeEventListener('keydown', closeOnEscape);
  }, [ref, isActive, onClose]);
}
