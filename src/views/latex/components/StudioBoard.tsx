import { isFairyFEN } from 'problemist/fairy';
import {
  type ReactNode,
  Suspense,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { Eraser } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { lazyPanel } from '@/lib/platform/lazyPanel';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { InteractiveBoard } from '@/modules/board/components/InteractiveBoard';
import { PiecePalette } from '@/modules/board/PiecePalette/PiecePalette';
import { useDragState } from '@/modules/editor/hooks/useDragState';
import { useStudioBoard } from '@/views/latex/hooks/useStudioBoard';
import { PRINT_THEME } from '@/views/latex/utils/boardPreview';

import styles from './styles/studio-board.module.scss';

const { Component: FairyPalette } = lazyPanel('fairy-palette', () =>
  import('@/modules/fairy/SymbolPalette/FairySymbolPalette').then(
    (module) => module.FairySymbolPalette
  )
);
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface StudioBoardProps {
  fen: string;
  flipped: boolean;
  onChange: (fen: string) => void;
  footer?: ReactNode;
  sideContent?: ReactNode;
}

const PALETTES = [
  { value: 'standard', label: 'Standard' },
  { value: 'fairy', label: 'Fairy' }
] as const;

export function StudioBoard({
  fen,
  flipped,
  onChange,
  footer,
  sideContent
}: StudioBoardProps) {
  const { pieceStyle } = useBoardAppearance();
  const { snapshot, selection, drop, remove, selectSquare } = useStudioBoard(
    fen,
    onChange
  );
  const { DragProvider, onDragEnd } = useDragState({ handlePieceDrop: drop });
  const [palette, setPalette] = useState<'standard' | 'fairy'>(() =>
    isFairyFEN(fen) ? 'fairy' : 'standard'
  );
  const { pieceImages, error } = usePieceImages(pieceStyle, {
    ...(snapshot ? { board: snapshot.board } : {}),
    ...(selection.selectedPalettePiece
      ? { selectedPiece: selection.selectedPalettePiece }
      : {})
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const valid = snapshot !== null;
  useLayoutEffect(() => {
    const root = rootRef.current;
    const board = boardRef.current;
    if (!root || !board) return;
    const resize = () => {
      const width = board.getBoundingClientRect().width;
      root.style.setProperty('--square-size', width / 8 + 'px');
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(board);
    return () => observer.disconnect();
  }, [valid]);
  if (!snapshot)
    return (
      <>
        <p role="status" className={styles.empty}>
          {t('Enter a valid position to edit the board.')}
        </p>
        <div className={styles.controls}>{sideContent}</div>
      </>
    );
  return (
    <DragProvider onDragEnd={onDragEnd} onDragStart={selection.clearSelection}>
      <div
        ref={rootRef}
        className={styles.root}
        data-studio-board=""
        role="presentation"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            selection.clearSelection();
            selection.clearTool();
          }
        }}
      >
        <div className={styles.boardColumn}>
          <div className={styles.ranks} aria-hidden="true">
            {(flipped ? [...RANKS].reverse() : RANKS).map((rank) => (
              <span key={rank}>{rank}</span>
            ))}
          </div>
          <div ref={boardRef} className={styles.board}>
            <InteractiveBoard
              drawingEnabled={false}
              squarePattern="hatched"
              board={snapshot.board}
              lightSquare={PRINT_THEME.light}
              darkSquare={PRINT_THEME.dark}
              pieceImages={pieceImages}
              flipped={flipped}
              onPieceDrop={drop}
              onPieceRemove={remove}
              onSquareSelect={selectSquare}
              selectedSquare={selection.selectedSquare}
              tool={selection.tool === 'erase' ? 'erase' : null}
              onKeyboardApi={selection.registerKeyboardApi}
              onKeyboardInteraction={selection.clearPointerSelection}
            />
          </div>
          <div className={styles.files} aria-hidden="true">
            {(flipped ? [...FILES].reverse() : FILES).map((file) => (
              <span key={file}>{file}</span>
            ))}
          </div>
          <div className={styles.footer}>{footer}</div>
        </div>
        <div className={styles.controls}>
          <section className={styles.palette} aria-label={t('Piece Palette')}>
            <div className={styles.paletteBar}>
              <h3 className={styles.paletteTitle}>{t('Piece Palette')}</h3>
              <div
                className={styles.paletteTabs}
                role="group"
                aria-label={t('Pieces')}
              >
                {PALETTES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    className={styles.tool}
                    aria-pressed={palette === value}
                    onClick={() => {
                      selection.clearSelection();
                      selection.clearTool();
                      setPalette(value);
                    }}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={styles.tool}
                aria-label={t('Erase pieces')}
                aria-pressed={selection.tool === 'erase'}
                onClick={() => selection.toggleTool('erase')}
              >
                <Eraser aria-hidden="true" />
                {t('Erase')}
              </button>
            </div>
            {palette === 'standard' ? (
              <div className={styles.pieces}>
                <PiecePalette
                  pieceImages={pieceImages}
                  selectedPiece={selection.selectedPalettePiece}
                  onSelect={selection.togglePalettePiece}
                  onKeyboardPick={selection.pickFromPalette}
                />
              </div>
            ) : (
              <Suspense
                fallback={<p role="status">{t('Loading fairy pieces…')}</p>}
              >
                <FairyPalette
                  pieceStyle={pieceStyle}
                  selectedPiece={selection.selectedPalettePiece}
                  onSelect={selection.togglePalettePiece}
                  onKeyboardPick={selection.pickFromPalette}
                />
              </Suspense>
            )}
            {error && <p role="status">{error}</p>}
          </section>
          {sideContent}
        </div>
      </div>
    </DragProvider>
  );
}
