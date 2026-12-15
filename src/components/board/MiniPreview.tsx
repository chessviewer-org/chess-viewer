import { type CSSProperties, memo, useMemo } from 'react';

import { BoardBackdrop } from '@/components/interactions/Board/components/BoardBackdrop';
import boardStyles from '@/components/interactions/Board/styles/board.module.scss';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from '@/shared/constants';
import { useSquarePatternSetting } from '@/shared/hooks/useSquarePattern';
import type { ChessBoard } from '@/shared/types';
import { parseFEN } from '@/shared/utils/fenParser';
import { getPieceKey } from '@/shared/utils/pieceUtils';

import styles from './styles/mini-preview.module.scss';

interface MiniPreviewProps {
  fen: string;
  lightSquare?: string;
  darkSquare?: string;
  pieceImages: Record<string, HTMLImageElement>;
  piecesLoading?: boolean;
}

export const MiniPreview = memo(function MiniPreview({
  fen,
  lightSquare = DEFAULT_LIGHT_SQUARE,
  darkSquare = DEFAULT_DARK_SQUARE,
  pieceImages,
  piecesLoading = false
}: MiniPreviewProps) {
  const [squarePattern] = useSquarePatternSetting();
  const hatched = squarePattern === 'hatched';
  const board = useMemo<ChessBoard | null>(() => {
    try {
      return parseFEN(fen);
    } catch {
      return null;
    }
  }, [fen]);

  const pieces = board?.flatMap((rank, row) =>
    rank.flatMap((cell, col) => {
      const key = getPieceKey(cell);
      return key ? [{ row, col, image: pieceImages[key] }] : [];
    })
  );
  const artworkReady =
    !piecesLoading ||
    pieces?.every(({ image }) => image?.complete && image.naturalWidth > 0);

  return (
    <div
      className={styles.preview}
      style={{ '--board-light': lightSquare } as CSSProperties}
    >
      {board ? (
        <>
          <BoardBackdrop
            light={lightSquare}
            dark={darkSquare}
            hatched={hatched}
            crispSquares
          />
          {artworkReady &&
            pieces?.map(({ row, col, image }) =>
              image?.src ? (
                <div
                  key={row * 8 + col}
                  className={
                    hatched && (row + col) % 2 === 1
                      ? `${styles.piece} ${boardStyles.halo}`
                      : styles.piece
                  }
                  style={{ gridArea: `${row + 1} / ${col + 1}` }}
                >
                  <img src={image.src} alt="" draggable={false} />
                </div>
              ) : null
            )}
        </>
      ) : (
        <div className={styles.error}>
          <div className={styles.errorBody}>
            <p className={styles.errorText}>Invalid FEN</p>
          </div>
        </div>
      )}
    </div>
  );
});
