import { useCallback, useContext, useRef } from 'react';

import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { dragThreshold } from '@/lib/preferences/a11yUtils';
import {
  DragApiCtx,
  TOUCH_GHOST_SCALE,
  TOUCH_HOLD_MS,
  useDragSelector
} from '@/modules/board/drag/dragContext';
import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { createGhost } from '@/modules/board/drag/dragGhost';

export * from '@/modules/board/drag/dragContext';

interface UseDraggableOptions {
  data: ChessDragData;
  imageSrc: string | null;
  disabled?: boolean;
}

export function useDraggable({
  data,
  imageSrc,
  disabled
}: UseDraggableOptions) {
  const { startDrag, isDragging: dragInProgress } = useContext(DragApiCtx);
  const dataRef = useLatestRef(data);
  const touchElRef = useRef<HTMLElement | null>(null);

  const isDragging = useDragSelector(
    (active) =>
      !!active &&
      active.piece === data.piece &&
      active.fromRow === data.fromRow &&
      active.fromCol === data.fromCol &&
      active.isFromPalette === data.isFromPalette
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (disabled || !imageSrc || !e.isPrimary || dragInProgress()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const el = e.currentTarget;
      const { clientX: startX, clientY: startY, pointerId, pointerType } = e;
      const threshold = dragThreshold(pointerType);
      const needsHold = pointerType !== 'mouse';
      let holdTimer = 0;

      el.setPointerCapture(pointerId);

      const cleanup = () => {
        window.clearTimeout(holdTimer);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', cleanup);
        el.removeEventListener('pointercancel', cleanup);
        if (el.hasPointerCapture(pointerId))
          el.releasePointerCapture(pointerId);
      };

      const begin = (x: number, y: number) => {
        cleanup();
        const { width, height } = el.getBoundingClientRect();
        const scale = pointerType === 'mouse' ? 1 : TOUCH_GHOST_SCALE;
        const { ghost, half } = createGhost(
          imageSrc,
          Math.max(width, height) * scale,
          x,
          y
        );
        startDrag({
          dragData: dataRef.current,
          ghost,
          halfSize: half,
          pointerId
        });
      };

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < threshold)
          return;
        if (needsHold) {
          cleanup();
          return;
        }
        ev.preventDefault();
        begin(ev.clientX, ev.clientY);
      };

      if (needsHold) {
        holdTimer = window.setTimeout(
          () => begin(startX, startY),
          TOUCH_HOLD_MS
        );
      }

      el.addEventListener('pointermove', onMove, { passive: false });
      el.addEventListener('pointerup', cleanup);
      el.addEventListener('pointercancel', cleanup);
    },
    [disabled, imageSrc, startDrag, dragInProgress, dataRef]
  );

  const blockTouchScroll = useCallback(
    (ev: TouchEvent) => {
      if (dragInProgress()) ev.preventDefault();
    },
    [dragInProgress]
  );

  const touchRef = useCallback(
    (el: HTMLElement | null) => {
      touchElRef.current?.removeEventListener('touchmove', blockTouchScroll);
      touchElRef.current = el;
      el?.addEventListener('touchmove', blockTouchScroll, { passive: false });
    },
    [blockTouchScroll]
  );

  return { isDragging, onPointerDown, touchRef };
}

interface UseDroppableOptions {
  id: string;
  data: Record<string, unknown>;
}

export function useDroppable({ id, data }: UseDroppableOptions) {
  const { registerDropTarget, unregisterDropTarget } = useContext(DragApiCtx);
  const stateRef = useLatestRef({
    data,
    registerDropTarget,
    unregisterDropTarget
  });

  return useCallback(
    (el: HTMLElement | null) => {
      if (el) {
        stateRef.current.registerDropTarget(id, el, stateRef.current.data);
      } else {
        stateRef.current.unregisterDropTarget(id);
      }
    },
    [id, stateRef]
  );
}
