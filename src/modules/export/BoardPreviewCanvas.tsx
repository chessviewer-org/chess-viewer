import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from 'problemist';
import { boardOutlineWidth } from 'problemist';
import { parseFEN } from 'problemist/fairy';
import {
  type CSSProperties,
  memo,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';

import { useElementWidth } from '@/lib/hooks/useElementWidth';
import { t } from '@/lib/language/translate';
import { boardImagesReady } from '@/lib/pieces/pieceArtwork';
import { logger } from '@/lib/platform/logger';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import type { BoardMarks } from '@/modules/board/boardMarks';
import { drawPreviewBoard } from '@/modules/export/drawPreviewBoard';
import styles from '@/modules/export/styles/board-preview-canvas.module.scss';

const GUTTER_RATIO = 0.05;

function parseBoard(fen: string) {
  try {
    const board = parseFEN(fen);
    return board?.length === 8 ? board : null;
  } catch {
    return null;
  }
}

interface BoardPreviewCanvasProps {
  fen: string;
  lightSquare?: string;
  darkSquare?: string;
  pieceImages: Record<string, HTMLImageElement>;
  piecesLoading?: boolean;
  showCoords?: boolean;
  showThinFrame?: boolean;
  flipped?: boolean;
  marks?: BoardMarks | undefined;
}

export const BoardPreviewCanvas = memo(
  function BoardPreviewCanvas({
    fen,
    lightSquare,
    darkSquare,
    pieceImages,
    piecesLoading = false,
    showCoords = false,
    showThinFrame = false,
    flipped = false,
    marks
  }: BoardPreviewCanvasProps) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const board = useMemo(() => parseBoard(fen), [fen]);
    const hasError = fen !== '' && board === null;
    const [squarePattern] = useSquarePatternSetting();

    const wrapperPx = useElementWidth(wrapperRef);

    const gutter = wrapperPx > 0 ? Math.round(wrapperPx * GUTTER_RATIO) : 0;
    const boardPx = Math.max(0, wrapperPx - gutter);
    const outlinePx = boardOutlineWidth(boardPx);

    const hasImages = Object.keys(pieceImages).length > 0;

    useLayoutEffect(() => {
      const canvas = canvasRef.current;
      return () => {
        if (!canvas) return;
        canvas.width = 0;
        canvas.height = 0;
      };
    }, []);

    useLayoutEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas || !board || boardPx <= 0 || !hasImages) return;
      if (piecesLoading && !boardImagesReady(fen, pieceImages)) return;

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) {
        logger.error('BoardPreviewCanvas: 2D context unavailable');
        return;
      }

      const light = lightSquare ?? DEFAULT_LIGHT_SQUARE;
      const dark = darkSquare ?? DEFAULT_DARK_SQUARE;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);

      canvas.width = Math.round(boardPx * dpr);
      canvas.height = Math.round(boardPx * dpr);
      canvas.style.width = `${boardPx}px`;
      canvas.style.height = `${boardPx}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      try {
        drawPreviewBoard(ctx, {
          board,
          boardPx,
          dpr,
          light,
          dark,
          pattern: squarePattern,
          flipped,
          pieceImages,
          marks
        });
      } catch (err: unknown) {
        logger.error('BoardPreviewCanvas render error:', err);
      }
    }, [
      board,
      fen,
      lightSquare,
      darkSquare,
      squarePattern,
      pieceImages,
      piecesLoading,
      flipped,
      hasImages,
      boardPx,
      marks
    ]);

    const ranks = flipped
      ? ['1', '2', '3', '4', '5', '6', '7', '8']
      : ['8', '7', '6', '5', '4', '3', '2', '1'];
    const files = flipped
      ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
      : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

    return (
      <div
        ref={wrapperRef}
        dir="ltr"
        className={styles.preview}
        style={
          {
            '--board-px': `${boardPx}px`,
            '--outline-px': `${outlinePx}px`
          } as CSSProperties
        }
      >
        <div className={styles.board}>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={styles.canvas}
          />
          {showThinFrame && <div className={styles.frame} />}
          {hasError && (
            <div className={styles.error}>
              <p className={styles.errorText}>{t('Invalid FEN')}</p>
            </div>
          )}
        </div>

        {showCoords && (
          <div className={styles.ranks} aria-hidden="true">
            {ranks.map((rank) => (
              <div key={rank} className={styles.rank}>
                {rank}
              </div>
            ))}
          </div>
        )}

        {showCoords && (
          <div className={styles.files} aria-hidden="true">
            {files.map((file) => (
              <div key={file} className={styles.file}>
                {file}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
  (prev, next) =>
    prev.fen === next.fen &&
    prev.lightSquare === next.lightSquare &&
    prev.darkSquare === next.darkSquare &&
    prev.pieceImages === next.pieceImages &&
    prev.piecesLoading === next.piecesLoading &&
    prev.showCoords === next.showCoords &&
    prev.showThinFrame === next.showThinFrame &&
    prev.flipped === next.flipped &&
    prev.marks === next.marks
);

BoardPreviewCanvas.displayName = 'BoardPreviewCanvas';
