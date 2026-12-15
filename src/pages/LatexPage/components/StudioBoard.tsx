import { BOARD_THEMES } from '@chessviewer-org/chess-viewer';
import {
  lazy,
  type ReactNode,
  Suspense,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { Eraser } from '@/assets/icons';
import { InteractiveBoard } from '@/components/interactions/Board';
import { useDragState } from '@/components/interactions/Editor/hooks/useDragState';
import { PiecePalette } from '@/components/interactions/PiecePalette/PiecePalette';
import { useStudioBoard } from '@/pages/LatexPage/hooks/useStudioBoard';
import { useBoardAppearance } from '@/shared/contexts/BoardAppearanceContext';
import { usePieceImages } from '@/shared/hooks/usePieceImages';
import { Segmented } from '@/shared/ui/form/Segmented';
import { isFairyFEN } from '@/shared/utils/fenParser';

import styles from './styles/studio-board.module.scss';

const FairyPalette = lazy(() =>
  import('@/components/interactions/PiecePalette/FairySymbolPalette').then(
    ({ FairySymbolPalette }) => ({ default: FairySymbolPalette })
  )
);
const PRINT = BOARD_THEMES['print']!;
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface StudioBoardProps {
  fen: string;
  flipped: boolean;
  onChange: (fen: string) => void;
  header?: ReactNode;
  footer?: ReactNode;
  sideContent?: ReactNode;
}

export function StudioBoard({
  fen,
  flipped,
  onChange,
  header,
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
      <div className={styles.root}>
        <div className={styles.boardColumn}>
          {header}
          <p role="status" className={styles.empty}>
            Enter a valid position to edit the board.
          </p>
        </div>
        <div className={styles.controls}>{sideContent}</div>
      </div>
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
          {header}
          <div className={styles.coordinates}>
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
                lightSquare={PRINT.light}
                darkSquare={PRINT.dark}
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
          </div>
          {footer}
        </div>
        <div className={styles.controls}>
          <section className={styles.palette} aria-label="Piece Palette">
            <div className={styles.heading}>
              <h3>Piece Palette</h3>
              <button
                type="button"
                className={styles.tool}
                aria-label="Erase pieces"
                aria-pressed={selection.tool === 'erase'}
                onClick={() => selection.toggleTool('erase')}
              >
                <Eraser aria-hidden="true" />
                Erase
              </button>
            </div>
            <Segmented
              label="Pieces"
              value={palette}
              onChange={(value) => {
                selection.clearSelection();
                selection.clearTool();
                setPalette(value);
              }}
              options={[
                { value: 'standard', label: 'Standard' },
                { value: 'fairy', label: 'Fairy' }
              ]}
            />
            {palette === 'standard' ? (
              <PiecePalette
                pieceImages={pieceImages}
                selectedPiece={selection.selectedPalettePiece}
                onSelect={selection.togglePalettePiece}
                onKeyboardPick={selection.pickFromPalette}
              />
            ) : (
              <Suspense fallback={<p role="status">Loading fairy pieces…</p>}>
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
