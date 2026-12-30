import { indicesToSquare as squareName } from 'problemist';
import { cellName } from 'problemist/fairy';
import { type KeyboardEvent, useCallback, useMemo, useState } from 'react';

import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { t, tKnown } from '@/lib/language/translate';
import type { BoardCell } from '@/lib/types';

import type {
  Cell,
  HeldPiece,
  UseBoardKeyboardParams,
  UseBoardKeyboardResult
} from './boardKeyboardTypes';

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
        const name = piece ? `${tKnown(cellName(piece))}, ` : '';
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
        t('{piece} placed on {square}', {
          piece: tKnown(cellName(carried.piece)),
          square: squareName(cur.row, cur.col)
        })
      );
      return;
    }
    const piece = board[cur.row]?.[cur.col] || '';
    if (!piece) {
      announce(
        t('{square} is empty, nothing to pick up', {
          square: squareName(cur.row, cur.col)
        })
      );
      return;
    }
    setHeld({ piece, from: { row: cur.row, col: cur.col } });
    announce(
      t(
        '{piece} picked up from {square}. Move with arrow keys, press Enter to place, Escape to cancel.',
        { piece: tKnown(cellName(piece)), square: squareName(cur.row, cur.col) }
      )
    );
  }, [board, onActivateSquare, onPieceDrop, announce, cursorRef, heldRef]);

  const cancel = useCallback(() => {
    if (heldRef.current) {
      announce(t('Cancelled'));
      setHeld(null);
    }
  }, [announce, heldRef]);

  const removeAtCursor = useCallback(() => {
    const cur = cursorRef.current;
    if (cur === null) return;
    const piece = board[cur.row]?.[cur.col] || '';
    if (!piece) return;
    onPieceRemove?.(cur.row, cur.col);
    announce(
      t('{piece} removed from {square}', {
        piece: tKnown(cellName(piece)),
        square: squareName(cur.row, cur.col)
      })
    );
  }, [board, onPieceRemove, announce, cursorRef]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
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
        t(
          '{piece} selected. Move to a square with arrow keys, press Enter to place, Escape to cancel.',
          { piece: tKnown(cellName(piece)) }
        )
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
