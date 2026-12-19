import { describeBoardPosition } from '@/lib/chess/boardCells';
import type { PreviewMove } from '@/lib/engines/core/types';
import { getPieceKey } from '@/lib/pieces/pieceUtils';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import { BoardBackdrop } from '@/modules/board/components/BoardBackdrop';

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
