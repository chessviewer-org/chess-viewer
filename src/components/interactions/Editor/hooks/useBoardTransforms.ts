import { useCallback } from 'react';

import { boardsEqual } from '@/components/interactions/Board/boardUpdates';
import {
  type MirrorAxis,
  mirrorBoard,
  mirrorBoardA1H8,
  mirrorBoardA8H1,
  mirrorBoardUpDown,
  otherSide,
  reverseColours,
  rotateBoardHalf,
  rotateBoardLeft,
  rotateBoardRight,
  shiftBoard,
  type ShiftDirection,
  swapColours,
  type Turn,
  withoutRights
} from '@/components/interactions/Editor/boardTransforms';
import type { useEditorBoard } from '@/components/interactions/Editor/hooks/useEditorBoard';
import type { ChessBoard } from '@/shared/types';
import { positionContext } from '@/shared/utils/fenParser';

interface Params {
  editor: Pick<ReturnType<typeof useEditorBoard>, 'board'> & {
    history: Pick<
      ReturnType<typeof useEditorBoard>['history'],
      'commitPosition'
    >;
  };
  fen: string;
  clearSelection: () => void;
}

const MIRRORS: Record<
  MirrorAxis,
  { transform: (board: ChessBoard) => ChessBoard; text: string }
> = {
  'left-right': { transform: mirrorBoard, text: 'Mirror left–right' },
  'up-down': { transform: mirrorBoardUpDown, text: 'Mirror up–down' },
  'a8-h1': { transform: mirrorBoardA8H1, text: 'Mirror across a8–h1' },
  'a1-h8': { transform: mirrorBoardA1H8, text: 'Mirror across a1–h8' }
};

const TURNS: Record<
  Turn,
  { transform: (board: ChessBoard) => ChessBoard; text: string }
> = {
  left: { transform: rotateBoardLeft, text: 'Rotate 90° left' },
  half: { transform: rotateBoardHalf, text: 'Rotate 180°' },
  right: { transform: rotateBoardRight, text: 'Rotate 90° right' }
};

export function useBoardTransforms({ editor, fen, clearSelection }: Params) {
  const { board, history } = editor;
  const { commitPosition } = history;

  const apply = useCallback(
    (
      transform: (board: ChessBoard) => ChessBoard,
      text: string,
      flipTurn = false
    ) => {
      const next = transform(board);
      if (boardsEqual(board, next)) return;
      clearSelection();
      const metadata = withoutRights(positionContext(fen).fenMetadata);
      commitPosition(next, flipTurn ? otherSide(metadata) : metadata, {
        kind: 'edit',
        text,
        description: flipTurn
          ? `${text}. Position edit; the side to move changes with the colours.`
          : `${text}. Position edit; does not advance the turn.`
      });
    },
    [board, fen, clearSelection, commitPosition]
  );

  return {
    mirror: useCallback(
      (axis: MirrorAxis) => apply(MIRRORS[axis].transform, MIRRORS[axis].text),
      [apply]
    ),
    rotate: useCallback(
      (turn: Turn) => apply(TURNS[turn].transform, TURNS[turn].text),
      [apply]
    ),
    shift: useCallback(
      (direction: ShiftDirection) =>
        apply(
          (current) => shiftBoard(current, direction),
          `Shift ${direction}`
        ),
      [apply]
    ),
    swap: useCallback(() => apply(swapColours, 'Swap colours'), [apply]),
    reverse: useCallback(
      () => apply(reverseColours, 'Reverse colours', true),
      [apply]
    )
  };
}
