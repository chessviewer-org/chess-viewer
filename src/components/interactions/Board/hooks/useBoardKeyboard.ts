import { indicesToSquare as squareName } from '@chessviewer-org/chess-viewer';
import { useCallback, useMemo, useState } from 'react';

import { useLatestRef } from '@/shared/hooks/useLatestRef';
import type { BoardCell } from '@/shared/types';
import { cellName } from '@/shared/utils/boardCells';

import type {
  Cell,
  HeldPiece,
  UseBoardKeyboardParams,
  UseBoardKeyboardResult
} from './boardKeyboardTypes';

export type { UseBoardKeyboardParams, UseBoardKeyboardResult };

const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1]
};

export function useBoardKeyboard({
  board,
  flipped,
  onPieceDrop,
  onPieceRemove,
  onActivateSquare,
  onInteract
}: UseBoardKeyboardParams): UseBoardKeyboardResult {
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [held, setHeld] = useState<HeldPiece | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const heldRef = useLatestRef(held);
  const cursorRef = useLatestRef(cursor);

  const announce = useCallback((msg: string) => {
    setAnnouncement((prev) => (prev.endsWith(' ') ? msg : `${msg} `));
  }, []);

  const moveCursor = useCallback(
    (dRow: number, dCol: number) => {
      const announceSquare = (row: number, col: number) => {
        const piece = board[row]?.[col] || '';
        const name = piece ? `${cellName(piece)}, ` : '';
        announce(`${name}${squareName(row, col)}`);
      };
      setCursor((cur) => {
        if (cur === null) {
          const corner = flipped ? 7 : 0;
          announceSquare(corner, corner);
          return { row: corner, col: corner };
        }
        const toBoard = (display: number) => (flipped ? 7 - display : display);
        const row = toBoard(Math.min(7, Math.max(0, toBoard(cur.row) + dRow)));
        const col = toBoard(Math.min(7, Math.max(0, toBoard(cur.col) + dCol)));
        if (row === cur.row && col === cur.col) return cur;
        announceSquare(row, col);
        return { row, col };
      });
    },
    [flipped, board, announce]
  );

  const activate = useCallback(() => {
    const cur = cursorRef.current;
    if (cur === null) return;
    if (onActivateSquare?.(cur.row, cur.col)) return;
    const carried = heldRef.current;
    if (carried) {
      onPieceDrop?.(
        carried.piece,
        carried.from?.row,
        carried.from?.col,
        cur.row,
        cur.col,
        carried.from === null
      );
      setHeld(null);
      announce(
        `${cellName(carried.piece)} placed on ${squareName(cur.row, cur.col)}`
      );
      return;
    }
    const piece = board[cur.row]?.[cur.col] || '';
    if (!piece) {
      announce(`${squareName(cur.row, cur.col)} is empty, nothing to pick up`);
      return;
    }
    setHeld({ piece, from: { row: cur.row, col: cur.col } });
    announce(
      `${cellName(piece)} picked up from ${squareName(cur.row, cur.col)}. Move with arrow keys, press Enter to place, Escape to cancel.`
    );
  }, [board, onActivateSquare, onPieceDrop, announce, cursorRef, heldRef]);

  const cancel = useCallback(() => {
    if (heldRef.current) {
      announce('Cancelled');
      setHeld(null);
    }
  }, [announce, heldRef]);

  const removeAtCursor = useCallback(() => {
    const cur = cursorRef.current;
    if (cur === null) return;
    const piece = board[cur.row]?.[cur.col] || '';
    if (!piece) return;
    onPieceRemove?.(cur.row, cur.col);
    announce(`${cellName(piece)} removed from ${squareName(cur.row, cur.col)}`);
  }, [board, onPieceRemove, announce, cursorRef]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.nativeEvent?.isComposing || e.ctrlKey || e.metaKey || e.altKey)
        return;
      const step = ARROW_STEPS[e.key];
      if (step) {
        onInteract?.();
        e.preventDefault();
        moveCursor(step[0], step[1]);
        return;
      }
      switch (e.key) {
        case 'Enter':
        case ' ':
        case 'Spacebar':
          e.preventDefault();
          if (e.repeat) break;
          onInteract?.();
          activate();
          break;
        case 'Escape':
          if (heldRef.current) {
            e.preventDefault();
            e.stopPropagation();
            cancel();
          }
          break;
        case 'Delete':
        case 'Backspace':
          if (cursorRef.current === null) return;
          onInteract?.();
          e.preventDefault();
          removeAtCursor();
          break;
        default:
          break;
      }
    },
    [
      moveCursor,
      activate,
      cancel,
      removeAtCursor,
      onInteract,
      cursorRef,
      heldRef
    ]
  );

  const onBlur = useCallback(() => {
    setCursor(null);
    const carried = heldRef.current;
    if (carried && carried.from !== null) setHeld(null);
  }, [heldRef]);

  const pickUpFromPalette = useCallback(
    (piece: BoardCell) => {
      setHeld({ piece, from: null });
      setCursor((cur) => cur ?? { row: flipped ? 7 : 0, col: flipped ? 7 : 0 });
      announce(
        `${cellName(piece)} selected. Move to a square with arrow keys, press Enter to place, Escape to cancel.`
      );
    },
    [announce, flipped]
  );

  const clearHeld = useCallback(() => {
    setHeld(null);
    setCursor(null);
  }, []);

  const activeDescendantId = cursor
    ? `sq-${cursor.row}-${cursor.col}`
    : undefined;
  const heldFrom = held?.from ?? null;

  return useMemo(
    () => ({
      cursor,
      heldFrom,
      activeDescendantId,
      announcement,
      onKeyDown,
      onBlur,
      pickUpFromPalette,
      clearHeld
    }),
    [
      cursor,
      heldFrom,
      activeDescendantId,
      announcement,
      onKeyDown,
      onBlur,
      pickUpFromPalette,
      clearHeld
    ]
  );
}
