import type { RefObject } from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import type { SolutionLine } from '@/lib/engines/core/types';
import { moveAt, type MoveLocation } from '@/modules/analysis/preview/lines';

const PREVIEW_SIZE = 224;
const PREVIEW_GAP = 6;
const MIN_PREVIEW_SIZE = 128;

type Origin = 'pointer' | 'focus';
type AutoScroll = 'idle' | 'moving' | 'done';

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
  const autoScroll = useRef<AutoScroll>('idle');
  const hoveredMove = target ? moveAt(solutions, target.location) : undefined;

  const hide = useCallback(() => {
    setTarget(null);
    setPlacement(null);
  }, []);

  const show = useCallback<ShowPreview>((location, element, origin) => {
    autoScroll.current = 'idle';
    setTarget({ location, element, origin });
  }, []);

  useEffect(() => {
    if (!active) hide();
  }, [active, hide]);

  useEffect(() => {
    if (target?.origin !== 'pointer') return;
    const followPointer = (event: PointerEvent) => {
      if (autoScroll.current === 'moving') return;
      autoScroll.current = 'idle';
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
      const panelRect = element
        .closest('[data-analysis-panel]')
        ?.getBoundingClientRect();
      const boundsLeft = panelRect?.left ?? 0;
      const boundsRight = panelRect?.right ?? window.innerWidth;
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
        autoScroll.current === 'idle'
      ) {
        autoScroll.current = 'moving';
        window.scrollBy(
          0,
          Math.min(MIN_PREVIEW_SIZE - available, scrollRemaining)
        );
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (cancelled) return;
            autoScroll.current = 'done';
            place();
          })
        );
        return;
      }

      const availableSize = Math.min(
        PREVIEW_SIZE,
        boundsRight - boundsLeft - 2 * PREVIEW_GAP,
        available
      );
      const size = (Math.floor((availableSize * ratio) / 8) * 8) / ratio;
      if (size <= 0) {
        hide();
        return;
      }
      const left = Math.max(
        boundsLeft + PREVIEW_GAP,
        Math.min(moveRect.left, boundsRight - size - PREVIEW_GAP)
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
