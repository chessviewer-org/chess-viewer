import { describeBoardPosition } from 'problemist/fairy';
import {
  type CSSProperties,
  type KeyboardEvent,
  memo,
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';

import type { BoardArrow } from '@/lib/engines/core/arrows';
import { t } from '@/lib/language/translate';
import type { BoardCell } from '@/lib/types';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import { type BoardMarks, NO_MARKS } from '@/modules/board/boardMarks';

import type {
  BoardKeyboardApi,
  InteractiveBoardProps
} from './interactiveBoardTypes';

export type { BoardKeyboardApi };
import { useBoardDrawing } from '@/modules/board/hooks/useBoardDrawing';
import { useBoardKeyboard } from '@/modules/board/hooks/useBoardKeyboard';
import { useBoardRootStyle } from '@/modules/board/hooks/useBoardRootStyle';
import styles from '@/modules/board/styles/board.module.scss';

import { BoardAnnouncements } from './BoardAnnouncements';
import { BoardBackdrop } from './BoardBackdrop';
import { BoardRank } from './BoardRank';
import { BoardShapes } from './BoardShapes';

const BOARD_INDICES = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const EMPTY_RANK: readonly BoardCell[] = Array<BoardCell>(8).fill('');

const NO_ARROWS: readonly BoardArrow[] = [];

const BOARD_LABEL =
  'Chess board, edit mode. Click a piece, then its destination to move it; click the selected piece again to cancel. Or use arrow keys to move, Enter or Space to pick up and place a piece, Delete to remove, Escape to cancel.';

const TOOL_LABELS = {
  erase:
    'Chess board. Erase mode. Use the arrow keys to move, then Enter or Space to remove the piece.',
  highlight:
    'Chess board. Highlight mode. Use the arrow keys to move, then Enter or Space to toggle the square highlight.',
  arrow:
    'Chess board. Arrow mode. Use the arrow keys to move, then Enter or Space to choose the start and end squares. Escape cancels the current arrow.'
} as const;

function groupDestinations(
  destinations: InteractiveBoardProps['destinations']
) {
  const rows = new Map<number, Map<number, boolean>>();
  for (const { to, capture } of destinations ?? [])
    rows.set(to[0], (rows.get(to[0]) ?? new Map()).set(to[1], capture));
  return rows;
}

export const InteractiveBoard = memo(function InteractiveBoard({
  board,
  lightSquare,
  darkSquare,
  pieceImages,
  flipped,
  drawingEnabled = true,
  squarePattern: patternOverride,
  onPieceDrop,
  onSquareSelect,
  selectedSquare,
  tool,
  onMarksChange,
  arrows,
  arrowKeysLeave = false,
  destinations,
  onPieceRemove,
  onKeyboardApi,
  onKeyboardInteraction
}: InteractiveBoardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const isKeyboardFocus = useRef(false);
  const onSquareSelectRef = useRef(onSquareSelect);
  useLayoutEffect(() => {
    onSquareSelectRef.current = onSquareSelect;
  }, [onSquareSelect]);
  const selectSquare = useCallback(
    (row: number, col: number) => onSquareSelectRef.current?.(row, col),
    []
  );
  const [preferredPattern] = useSquarePatternSetting();
  const squarePattern = patternOverride ?? preferredPattern;
  const {
    shapes,
    highlights,
    anchor,
    pending,
    clear,
    clearMarks,
    writeMarks,
    markSquare,
    markArrow,
    cancelArrow,
    handlers
  } = useBoardDrawing(boardRef, flipped, tool ?? null);
  const toolRef = useRef(tool);
  useLayoutEffect(() => {
    toolRef.current = tool;
  }, [tool]);
  useEffect(() => {
    if (!toolRef.current) clear();
  }, [board, clear]);
  const marksRef = useRef<BoardMarks>(NO_MARKS);
  useLayoutEffect(() => {
    marksRef.current = { shapes, highlights };
  }, [shapes, highlights]);
  const markCount = shapes.length + highlights.length + Number(anchor !== null);
  useEffect(() => {
    onMarksChange?.(markCount);
  }, [markCount, onMarksChange]);
  const applyTool = useCallback(
    (row: number, col: number) => {
      if (!tool) return false;
      if (tool === 'erase') {
        if (board[row]?.[col]) onPieceRemove?.(row, col);
      } else if (tool === 'highlight') markSquare([row, col]);
      else markArrow([row, col]);
      return true;
    },
    [tool, board, onPieceRemove, markSquare, markArrow]
  );
  const {
    cursor,
    heldFrom,
    activeDescendantId,
    announcement,
    onKeyDown,
    onBlur,
    pickUpFromPalette,
    clearHeld
  } = useBoardKeyboard({
    board,
    flipped,
    ...(onPieceDrop ? { onPieceDrop } : {}),
    ...(onPieceRemove ? { onPieceRemove } : {}),
    onActivateSquare: applyTool,
    ...(onKeyboardInteraction ? { onInteract: onKeyboardInteraction } : {})
  });

  useEffect(() => {
    if (!onKeyboardApi) return;
    onKeyboardApi({
      pickUpFromPalette: (piece: BoardCell) => {
        pickUpFromPalette(piece);
        boardRef.current?.focus();
      },
      clearHeld,
      clearMarks,
      readMarks: () => marksRef.current,
      writeMarks,
      focus: () => boardRef.current?.focus({ preventScroll: true })
    });
  }, [onKeyboardApi, pickUpFromPalette, clearHeld, clearMarks, writeMarks]);

  const destinationsByRow = useMemo(
    () => groupDestinations(destinations),
    [destinations]
  );

  const ranks = useMemo(
    () =>
      BOARD_INDICES.map((displayRow) => {
        const row = flipped ? 7 - displayRow : displayRow;
        return (
          <BoardRank
            key={row}
            row={row}
            rank={board[row] ?? EMPTY_RANK}
            flipped={flipped}
            hatched={squarePattern === 'hatched'}
            pieceImages={pieceImages}
            selectedCol={
              selectedSquare?.[0] === row ? selectedSquare[1] : undefined
            }
            cursorCol={cursor?.row === row ? cursor.col : undefined}
            heldCol={heldFrom?.row === row ? heldFrom.col : undefined}
            destinations={destinationsByRow.get(row)}
          />
        );
      }),
    [
      board,
      squarePattern,
      flipped,
      pieceImages,
      selectedSquare,
      cursor,
      heldFrom,
      destinationsByRow
    ]
  );

  const boardDescription = useMemo(
    () => describeBoardPosition(board, flipped),
    [board, flipped]
  );

  const rootStyle = useBoardRootStyle(
    lightSquare,
    darkSquare,
    squarePattern === 'hatched'
  );

  const onGridClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const square = event.target.closest<HTMLElement>('[data-row][data-col]');
    if (!square) return;
    event.stopPropagation();
    const row = Number(square.dataset['row']);
    const col = Number(square.dataset['col']);
    if (!applyTool(row, col)) selectSquare(row, col);
  };

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent?.isComposing) return;
    if (
      arrowKeysLeave &&
      !isKeyboardFocus.current &&
      cursor === null &&
      event.key.startsWith('Arrow')
    )
      return;
    if (
      tool === 'arrow' &&
      ((event.key === 'Escape' && (event.repeat || cancelArrow())) ||
        event.key === 'Delete' ||
        event.key === 'Backspace')
    ) {
      event.preventDefault();
      return;
    }
    onKeyDown(event);
  };

  return (
    <div
      dir="ltr"
      className={styles.root}
      style={rootStyle}
      {...(drawingEnabled ? handlers : {})}
    >
      <BoardAnnouncements
        description={boardDescription}
        announcement={announcement}
      />
      <div
        ref={boardRef}
        role="grid"
        tabIndex={0}
        aria-label={t(tool ? TOOL_LABELS[tool] : BOARD_LABEL)}
        {...(activeDescendantId
          ? { 'aria-activedescendant': activeDescendantId }
          : {})}
        data-square-pattern={squarePattern}
        data-tool={tool ?? undefined}
        onClick={onGridClick}
        onKeyDown={onGridKeyDown}
        onPointerDown={() => {
          isKeyboardFocus.current = false;
        }}
        onKeyUp={(event) => {
          if (event.key === 'Tab') isKeyboardFocus.current = true;
        }}
        onBlur={() => {
          onBlur();
          if (tool === 'arrow') cancelArrow();
        }}
        className={styles.grid}
        style={
          {
            '--board-light': lightSquare
          } as CSSProperties
        }
      >
        <BoardBackdrop
          light={lightSquare}
          dark={darkSquare}
          hatched={squarePattern === 'hatched'}
        />
        {ranks}
      </div>
      <BoardShapes
        arrows={arrows ?? NO_ARROWS}
        shapes={shapes}
        highlights={highlights}
        pending={pending ?? anchor}
        flipped={flipped}
      />
    </div>
  );
});
