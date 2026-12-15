import type { RefObject } from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import {
  moveAt,
  type MoveLocation
} from '@/components/interactions/Analysis/preview/lines';
import type { SolutionLine } from '@/engines/core/types';

const PREVIEW_SIZE = 224;
const PREVIEW_GAP = 6;
const MIN_PREVIEW_SIZE = 128;

type Origin = 'pointer' | 'focus';

export type ShowPreview = (
  location: MoveLocation,
  element: HTMLElement,
  origin: Origin
) => void;

interface Target {
  location: MoveLocation;
  element: HTMLElement;
  origin: Origin;
}

interface Placement {
  left: number;
  top: number;
  size: number;
}

export function useMovePreview(
  active: boolean,
  solutions: SolutionLine[],
  containerRef: RefObject<HTMLElement | null>
) {
  const [target, setTarget] = useState<Target | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const scrollingForPreview = useRef(false);
  const autoScrollPending = useRef(false);
  const hoveredMove = target ? moveAt(solutions, target.location) : undefined;

  const hide = useCallback(() => {
    scrollingForPreview.current = false;
    autoScrollPending.current = false;
    setTarget(null);
    setPlacement(null);
  }, []);

  const show = useCallback<ShowPreview>((location, element, origin) => {
    scrollingForPreview.current = false;
    autoScrollPending.current = false;
    setTarget({ location, element, origin });
  }, []);

  useEffect(() => {
    if (!active) hide();
  }, [active, hide]);

  useEffect(() => {
    if (target?.origin !== 'pointer') return;
    const followPointer = (event: PointerEvent) => {
      if (autoScrollPending.current) return;
      scrollingForPreview.current = false;
      const move =
        event.target instanceof Element
          ? event.target.closest('[data-preview-move]')
          : null;
      if (!move || !containerRef.current?.contains(move)) hide();
    };
    window.addEventListener('pointermove', followPointer);
    return () => window.removeEventListener('pointermove', followPointer);
  }, [target, hide, containerRef]);

  useLayoutEffect(() => {
    if (!target) return;
    if (!hoveredMove || !target.element.isConnected) {
      hide();
      return;
    }
    const { element } = target;
    let cancelled = false;

    const place = () => {
      if (cancelled) return;
      const moveRect = element.getBoundingClientRect();
      const rowRect =
        element.closest('[data-solution-row]')?.getBoundingClientRect() ??
        moveRect;
      const bounds =
        element.closest('[data-analysis-panel]')?.getBoundingClientRect() ??
        new DOMRect(0, 0, window.innerWidth, window.innerHeight);
      const ratio = window.devicePixelRatio;
      const top = Math.round((rowRect.bottom + PREVIEW_GAP) * ratio) / ratio;
      const available = window.innerHeight - top - PREVIEW_GAP;
      const scrollRemaining =
        document.documentElement.scrollHeight -
        window.innerHeight -
        window.scrollY;

      if (
        available < MIN_PREVIEW_SIZE &&
        scrollRemaining > 1 &&
        !scrollingForPreview.current
      ) {
        scrollingForPreview.current = true;
        autoScrollPending.current = true;
        window.scrollBy(
          0,
          Math.min(MIN_PREVIEW_SIZE - available, scrollRemaining)
        );
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (cancelled) return;
            place();
            autoScrollPending.current = false;
          })
        );
        return;
      }

      const availableSize = Math.max(
        0,
        Math.min(PREVIEW_SIZE, bounds.width - 2 * PREVIEW_GAP, available)
      );
      const size = (Math.floor((availableSize * ratio) / 8) * 8) / ratio;
      if (size < 1) {
        hide();
        return;
      }
      const left = Math.max(
        bounds.left + PREVIEW_GAP,
        Math.min(moveRect.left, bounds.right - size - PREVIEW_GAP)
      );
      setPlacement({ size, left: Math.round(left * ratio) / ratio, top });
    };

    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      cancelled = true;
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [target, hoveredMove, hide]);

  return { hoveredMove, placement, show, hide };
}
