import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import { BoardBackdrop } from '@/components/interactions/Board/components/BoardBackdrop';
import type { PreviewMove } from '@/engines/core/types';
import { usePieceImages } from '@/shared/hooks/usePieceImages';
import { useSquarePatternSetting } from '@/shared/hooks/useSquarePattern';
import { describeBoardPosition } from '@/shared/utils/boardCells';
import { getPieceKey } from '@/shared/utils/pieceUtils';

interface MiniBoardProps {
  move: PreviewMove;
  pieceStyle: string;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
}

export function MiniBoard({
  move,
  pieceStyle,
  lightSquare,
  darkSquare,
  flipped
}: MiniBoardProps) {
  const { pieceImages } = usePieceImages(pieceStyle, { board: move.board });
  const [squarePattern] = useSquarePatternSetting();
  return (
    <svg
      className={styles.miniBoard}
      viewBox="0 0 8 8"
      shapeRendering="geometricPrecision"
      role="img"
      aria-label={describeBoardPosition(move.board, flipped)}
    >
      <BoardBackdrop
        light={lightSquare}
        dark={darkSquare}
        hatched={squarePattern === 'hatched'}
      />
      {Array.from({ length: 64 }, (_, index) => {
        const col = flipped ? 7 - (index % 8) : index % 8;
        // Engine boards use rank 8 first, just like the editor.
        const actualRow = flipped
          ? 7 - Math.floor(index / 8)
          : Math.floor(index / 8);
        const cell = move.board[actualRow]?.[col] ?? '';
        const key = getPieceKey(cell);
        const image = key ? pieceImages[key] : undefined;
        return (
          <image
            key={`${actualRow}-${col}`}
            x={index % 8}
            y={Math.floor(index / 8)}
            width="1"
            height="1"
            href={image?.src}
          />
        );
      })}
    </svg>
  );
}
