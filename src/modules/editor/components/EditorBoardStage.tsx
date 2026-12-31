import type { CSSProperties } from 'react';

import type { BoardArrow } from '@/lib/engines/core/arrows';
import type { PreviewMove } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import type { ChessBoard } from '@/lib/types';
import { InteractiveBoard } from '@/modules/board/components/InteractiveBoard';
import { MoveAnimation } from '@/modules/board/components/MoveAnimation';
import styles from '@/modules/editor/styles/chess-editor.module.scss';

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
    | 'arrowKeysLeave'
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
        <div dir="ltr" className={styles.editorBoardInner}>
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
                  {t('Checking move…')}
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
