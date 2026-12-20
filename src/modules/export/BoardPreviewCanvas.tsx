import { boardOutlineWidth } from '@chessviewer-org/chess-viewer';
import { BOARD_THEMES } from '@chessviewer-org/chess-viewer';
import {
  type CSSProperties,
  memo,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';

import { parseFEN } from '@/lib/chess/fenParser';
import { useElementWidth } from '@/lib/hooks/useElementWidth';
import { boardImagesReady } from '@/lib/pieces/pieceUtils';
import { logger } from '@/lib/platform/logger';
import { useSquarePatternSetting } from '@/modules/appearance/hooks/useSquarePattern';
import { drawPreviewBoard } from '@/modules/export/drawPreviewBoard';
import styles from '@/modules/export/styles/board-preview-canvas.module.scss';

const DEFAULT_LIGHT = BOARD_THEMES['classic']?.light ?? '#f0d9b5';
const DEFAULT_DARK = BOARD_THEMES['classic']?.dark ?? '#b58863';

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
    flipped = false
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

      const light = lightSquare ?? DEFAULT_LIGHT;
      const dark = darkSquare ?? DEFAULT_DARK;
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
          pieceImages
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
      boardPx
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
        className={styles['preview']}
        style={
          {
            '--board-px': `${boardPx}px`,
            '--outline-px': `${outlinePx}px`
          } as CSSProperties
        }
      >
        <div className={styles['board']}>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={styles['canvas']}
          />
          {showThinFrame && <div className={styles['frame']} />}
          {hasError && (
            <div className={styles['error']}>
              <p className={styles['errorText']}>Invalid FEN</p>
            </div>
          )}
        </div>

        {showCoords && (
          <div className={styles['ranks']} aria-hidden="true">
            {ranks.map((rank) => (
              <div key={rank} className={styles['rank']}>
                {rank}
              </div>
            ))}
          </div>
        )}

        {showCoords && (
          <div className={styles['files']} aria-hidden="true">
            {files.map((file) => (
              <div key={file} className={styles['file']}>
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
    prev.flipped === next.flipped
);

BoardPreviewCanvas.displayName = 'BoardPreviewCanvas';
