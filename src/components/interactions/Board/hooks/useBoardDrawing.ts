import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import type { BoardTool } from '@/components/interactions/Board/components/interactiveBoardTypes';
import type { Square } from '@/engines/core/arrows';

export type Brush = 'green' | 'red' | 'blue' | 'yellow';

export interface Shape {
  from: Square;
  to: Square;
  brush: Brush;
  pinned?: true;
}

export interface Highlight {
  square: Square;
  brush: Brush;
}

const HIGHLIGHT_BRUSH: Brush = 'yellow';
const ARROW_BRUSH: Brush = 'green';

const BRUSHES: readonly Brush[] = ['green', 'red', 'blue', 'yellow'];

function brushOf(event: ReactPointerEvent): Brush | null {
  const blue =
    event.altKey || event.metaKey || event.getModifierState?.('AltGraph');
  if (event.button === 2) {
    const red = event.shiftKey || event.ctrlKey;
    return BRUSHES[Number(!!red) + 2 * Number(!!blue)]!;
  }
  if (event.button === 0 && (event.shiftKey || event.altKey))
    return blue ? 'blue' : 'green';
  return null;
}

const sameSquare = (a: Square, b: Square) => a[0] === b[0] && a[1] === b[1];

export function toggleShape(known: readonly Shape[], shape: Shape): Shape[] {
  const same = known.find(
    (other) =>
      sameSquare(other.from, shape.from) && sameSquare(other.to, shape.to)
  );
  const rest = known.filter((other) => other !== same);
  return same?.brush === shape.brush ? rest : [...rest, shape];
}

export function toggleHighlight(
  known: readonly Highlight[],
  square: Square,
  brush: Brush = HIGHLIGHT_BRUSH
): Highlight[] {
  const same = known.find((other) => sameSquare(other.square, square));
  const rest = known.filter((other) => other !== same);
  return same?.brush === brush ? rest : [...rest, { square, brush }];
}

export function useBoardDrawing(
  gridRef: RefObject<HTMLElement | null>,
  flipped: boolean,
  tool: BoardTool | null = null
) {
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [anchor, setAnchor] = useState<Square | null>(null);
  const [pending, setPending] = useState<Shape | null>(null);
  const anchorRef = useRef<Square | null>(null);
  const activeGesture = useRef<{
    pointerId: number;
    cancel: () => void;
  } | null>(null);
  const suppressClick = useRef(false);

  const squareAt = useCallback(
    (x: number, y: number): Square | null => {
      const rect = gridRef.current?.getBoundingClientRect();
      if (!rect?.width || !rect.height) return null;
      const col = Math.floor(((x - rect.left) / rect.width) * 8);
      const row = Math.floor(((y - rect.top) / rect.height) * 8);
      if (col < 0 || col > 7 || row < 0 || row > 7) return null;
      return flipped ? [7 - row, 7 - col] : [row, col];
    },
    [gridRef, flipped]
  );

  const clear = useCallback(
    () =>
      setShapes((current) =>
        current.some((shape) => !shape.pinned)
          ? current.filter((shape) => shape.pinned)
          : current
      ),
    []
  );

  const updateAnchor = useCallback((square: Square | null) => {
    anchorRef.current = square;
    setAnchor(square);
  }, []);

  const cancelArrow = useCallback(() => {
    const wasDrawing =
      activeGesture.current !== null || anchorRef.current !== null;
    activeGesture.current?.cancel();
    updateAnchor(null);
    return wasDrawing;
  }, [updateAnchor]);

  const clearMarks = useCallback(() => {
    cancelArrow();
    setShapes((current) => (current.length ? [] : current));
    setHighlights((current) => (current.length ? [] : current));
  }, [cancelArrow]);

  const markSquare = useCallback(
    (square: Square) =>
      setHighlights((known) => toggleHighlight(known, square)),
    []
  );

  const markArrow = useCallback(
    (square: Square, brush = ARROW_BRUSH) => {
      const from = anchorRef.current;
      if (!from) {
        updateAnchor(square);
        return;
      }
      updateAnchor(null);
      if (sameSquare(from, square)) return;
      setShapes((known) =>
        toggleShape(known, { from, to: square, brush, pinned: true })
      );
    },
    [updateAnchor]
  );

  useLayoutEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- End the gesture when its mode or coordinate mapping changes.
    cancelArrow();
    return () => activeGesture.current?.cancel();
  }, [cancelArrow, flipped, tool]);

  const onPointerDownCapture = useCallback(
    (event: ReactPointerEvent) => {
      const pointerId = event.pointerId;
      const previous = activeGesture.current;
      if (previous && previous.pointerId !== pointerId) return;
      previous?.cancel();
      suppressClick.current = false;

      const arrowTool = tool === 'arrow' && event.button === 0;
      const gestureBrush = brushOf(event);
      if (!arrowTool && !gestureBrush) {
        if (event.button === 0 && !tool) clear();
        return;
      }
      const from = squareAt(event.clientX, event.clientY);
      if (!from) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick.current = event.button === 0;

      const brush = gestureBrush ?? ARROW_BRUSH;
      const buttonMask = event.button === 2 ? 2 : 1;
      let target: Square | null = from;
      const move = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        if ((event.buttons & buttonMask) === 0) {
          cancel();
          return;
        }
        const to = squareAt(event.clientX, event.clientY);
        if (to && target && sameSquare(target, to)) return;
        target = to;
        setPending(to ? { from, to, brush } : null);
      };
      const finish = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        cancel();
        if (event.type === 'pointercancel') return;
        const to = squareAt(event.clientX, event.clientY);
        if (!to) return;
        if (arrowTool && sameSquare(from, to)) {
          markArrow(to, brush);
          return;
        }
        updateAnchor(null);
        const shape: Shape = { from, to, brush };
        if (tool === 'arrow') shape.pinned = true;
        setShapes((known) => toggleShape(known, shape));
      };
      const escape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        cancelArrow();
      };
      const cancel = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        window.removeEventListener('blur', cancelArrow);
        window.removeEventListener('keydown', escape, true);
        activeGesture.current = null;
        setPending(null);
      };
      activeGesture.current = { pointerId, cancel };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      window.addEventListener('blur', cancelArrow);
      window.addEventListener('keydown', escape, true);
      setPending({ from, to: from, brush });
    },
    [cancelArrow, clear, markArrow, squareAt, tool, updateAnchor]
  );

  const onClickCapture = useCallback((event: ReactMouseEvent) => {
    if (!event.detail || !suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return {
    shapes,
    highlights,
    anchor: anchor ? { from: anchor, to: anchor, brush: ARROW_BRUSH } : null,
    pending,
    clear,
    clearMarks,
    markSquare,
    markArrow,
    cancelArrow,
    handlers: {
      onPointerDownCapture,
      onClickCapture,
      onContextMenu: (event: { preventDefault: () => void }) =>
        event.preventDefault()
    }
  };
}
