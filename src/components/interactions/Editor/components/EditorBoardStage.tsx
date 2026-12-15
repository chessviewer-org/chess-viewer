import type { CSSProperties } from 'react';

import { InteractiveBoard } from '@/components/interactions/Board';
import { MoveAnimation } from '@/components/interactions/Board/components/MoveAnimation';
import styles from '@/components/interactions/Editor/styles/chess-editor.module.scss';
import type { BoardArrow } from '@/engines/core/arrows';
import type { PreviewMove } from '@/engines/core/types';
import type { ChessBoard } from '@/shared/types';

import { BoardCoordinates } from './BoardCoordinates';

type BoardProps = Parameters<typeof InteractiveBoard>[0];

interface Props {
  board: ChessBoard;
  pieceImages: Record<string, HTMLImageElement>;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  animated: { id: number; move: PreviewMove } | null;
  onAnimationDone: (id: number) => void;
  pending: boolean;
  arrows: readonly BoardArrow[] | undefined;
  interaction: Pick<
    BoardProps,
    | 'onPieceDrop'
    | 'onSquareSelect'
    | 'selectedSquare'
    | 'tool'
    | 'onMarksChange'
    | 'destinations'
    | 'onPieceRemove'
    | 'onKeyboardApi'
    | 'onKeyboardInteraction'
  >;
}

export function EditorBoardStage({
  board,
  pieceImages,
  lightSquare,
  darkSquare,
  flipped,
  animated,
  onAnimationDone,
  pending,
  arrows,
  interaction
}: Props) {
  const animation = animated?.move.animation;
  return (
    <div className={styles.editorBoardCol}>
      <div className={styles.editorBoardWrap}>
        <div className={styles.editorBoardInner}>
          <div className={styles.editorBoardSquare}>
            <div
              className={styles.editorBoardContainer}
              data-animating={!!animation}
              aria-busy={pending}
            >
              <InteractiveBoard
                board={board}
                lightSquare={lightSquare}
                darkSquare={darkSquare}
                pieceImages={pieceImages}
                flipped={flipped}
                arrows={arrows}
                {...interaction}
              />
              {animated && animation && (
                <MoveAnimation
                  key={animated.id}
                  id={animated.id}
                  animation={animation}
                  board={animated.move.board}
                  pieceImages={pieceImages}
                  flipped={flipped}
                  lightSquare={lightSquare}
                  onDone={onAnimationDone}
                />
              )}
              {pending && (
                <span role="status" className={styles.editorMovePending}>
                  Checking move…
                </span>
              )}
              <div
                className={styles.editorBoardFrame}
                style={{ '--frame-color': darkSquare } as CSSProperties}
              />
            </div>
            <BoardCoordinates flipped={flipped} />
          </div>
        </div>
      </div>
    </div>
  );
}
