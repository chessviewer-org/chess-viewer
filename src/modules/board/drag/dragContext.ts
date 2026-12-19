import { createContext, useContext, useSyncExternalStore } from 'react';

import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';

export const DROP_ID_ATTR = 'data-drop-id';
export const DRAG_OVER_ATTR = 'data-drag-over';

export const TOUCH_GHOST_SCALE = 1.4;
export const TOUCH_HOLD_MS = 200;

export interface DragSession {
  dragData: ChessDragData;
  ghost: HTMLDivElement;
  halfSize: number;
  pointerId: number;
}

export interface DragApi {
  startDrag(session: DragSession): void;
  isDragging(): boolean;
  getActive(): ChessDragData | null;
  subscribe(listener: () => void): () => void;
  registerDropTarget(
    id: string,
    el: HTMLElement,
    data: Record<string, unknown>
  ): void;
  unregisterDropTarget(id: string): void;
}

export const DragApiCtx = createContext<DragApi>({
  startDrag: () => {},
  isDragging: () => false,
  getActive: () => null,
  subscribe: () => () => {},
  registerDropTarget: () => {},
  unregisterDropTarget: () => {}
});

export function useDragSelector<T>(
  select: (active: ChessDragData | null) => T
): T {
  const { subscribe, getActive } = useContext(DragApiCtx);
  return useSyncExternalStore(subscribe, () => select(getActive()));
}
