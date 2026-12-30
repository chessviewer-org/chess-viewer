import { boardOutlineWidth } from 'problemist';
import { LATEX_PACKAGE_META } from 'problemist/latex';
import {
  type CSSProperties,
  memo,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { t } from '@/lib/language/translate';
import {
  type BoardPreviewPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { classNames } from '@/ui/classNames';
import { usePreviewGlyphs } from '@/views/latex/hooks/usePreviewGlyphs';
import { previewDataUri } from '@/views/latex/utils/boardPreview';

import styles from './styles/paper-board.module.scss';

const MIN_BOARD_PX = 32;
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function useAvailableWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = (measured: number) =>
      setWidth(measured > 0 ? Math.max(MIN_BOARD_PX, Math.floor(measured)) : 0);
    update(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) =>
      update(entry?.contentRect.width ?? 0)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

interface PaperBoardProps extends BoardPreviewPosition {
  latexPackage: StudioSettings['latexPackage'];
  showCoords?: boolean;
  alt: string;
  plain?: boolean;
  className?: string;
}

export const PaperBoard = memo(function PaperBoard({
  fen,
  flipped: positionFlipped,
  squares,
  rings,
  arrows,
  squareColor,
  ringColor,
  arrowColor,
  latexPackage,
  showCoords,
  alt,
  plain = false,
  className = ''
}: PaperBoardProps) {
  const [ref, width] = useAvailableWidth();
  const { glyphs, sources } = usePreviewGlyphs();
  const meta = LATEX_PACKAGE_META[latexPackage];
  const coords = !plain && latexPackage !== 'diagram' && showCoords;
  const flipped = meta.supportsFlip && positionFlipped;
  const showAnnotations = !plain && meta.supportsMarks;
  const previewSquares = showAnnotations ? squares : '';
  const previewRings = showAnnotations ? rings : '';
  const previewArrows = showAnnotations ? arrows : '';

  const boardPx = width
    ? Math.floor((width - boardOutlineWidth(width) * 2) / 8) * 8
    : 0;
  const outline = boardPx ? boardOutlineWidth(boardPx) : 0;
  const imagePx = boardPx + outline * 2;

  const src = useMemo(() => {
    if (!boardPx || !glyphs) return null;
    return previewDataUri(
      {
        fen,
        flipped,
        squares: previewSquares,
        rings: previewRings,
        arrows: previewArrows,
        squareColor,
        ringColor,
        arrowColor
      },
      {
        size: boardPx,
        showAnnotations,
        thumbnail: plain
      },
      glyphs
    );
  }, [
    fen,
    flipped,
    previewSquares,
    previewRings,
    previewArrows,
    squareColor,
    ringColor,
    arrowColor,
    plain,
    boardPx,
    showAnnotations,
    glyphs
  ]);

  const boardStyle = {
    '--paper-board-size': imagePx ? `${imagePx}px` : '100%',
    '--paper-board-inset': `${outline}px`,
    '--paper-board-label': `${Math.min(14, Math.max(9, boardPx / 26))}px`
  } as CSSProperties;
  const files = flipped ? [...FILES].reverse() : FILES;
  const ranks = flipped ? [...RANKS].reverse() : RANKS;

  return (
    <div
      className={classNames(styles.paperBoard, className)}
      data-coordinates={coords || undefined}
      data-piece-sources={sources}
      style={boardStyle}
    >
      {coords && (
        <div aria-hidden="true" className={styles.ranks}>
          {ranks.map((rank) => (
            <span key={rank}>{rank}</span>
          ))}
        </div>
      )}
      <div ref={ref} className={styles.imageColumn}>
        {src || !width || !glyphs ? (
          <img
            src={src ?? undefined}
            alt={alt}
            width={imagePx || undefined}
            height={imagePx || undefined}
            decoding="async"
            draggable={false}
            className={styles.image}
          />
        ) : (
          <span className={styles.error}>{t('Invalid FEN')}</span>
        )}
      </div>
      {coords && (
        <div aria-hidden="true" className={styles.files}>
          {files.map((file) => (
            <span key={file}>{file}</span>
          ))}
        </div>
      )}
    </div>
  );
});
