import {
  type ComponentProps,
  type ComponentType,
  lazy,
  type ReactNode,
  Suspense
} from 'react';

import { usePanelCloseMotion } from '@/components/interactions/Editor/hooks/usePanelCloseMotion';
import styles from '@/components/interactions/Editor/styles/chess-editor.module.scss';
import { PiecePalette } from '@/components/interactions/PiecePalette';
import type { FairySymbolPaletteProps } from '@/components/interactions/PiecePalette/FairySymbolPalette';
import type { PreviousMove } from '@/engines/popeye/moves';
import type { BoardCell } from '@/shared/types';
import { Checkbox } from '@/shared/ui/Checkbox';

const PopeyeAnalysisPanel = lazy(() =>
  import('@/components/interactions/Analysis/components/PopeyeAnalysisPanel').then(
    ({ PopeyeAnalysisPanel: component }) => ({ default: component })
  )
);
const StockfishAnalysisPanel = lazy(() =>
  import('@/components/interactions/Analysis/components/StockfishAnalysisPanel').then(
    ({ StockfishAnalysisPanel: component }) => ({ default: component })
  )
);

export type AnalysisProps = ComponentProps<typeof StockfishAnalysisPanel>;

interface Props {
  variant: 'standard' | 'fairy';
  fairyPalette: ComponentType<FairySymbolPaletteProps> | undefined;
  commandBar: ReactNode;
  databaseSearch: ReactNode;
  analysisOpen: boolean;
  analysisMounted: boolean;
  analysisProps: AnalysisProps;
  previousMove: PreviousMove | undefined;
  pieceStyle: string;
  pieceImages: Record<string, HTMLImageElement>;
  pieceError: string | null | undefined;
  selectedPiece: BoardCell | null;
  onKeyboardPick: (piece: BoardCell) => void;
  onSelectPiece: (piece: BoardCell) => void;
  boardTools: ReactNode;
  positionDetails: ReactNode;
}

export function EditorSidePanel({
  variant,
  fairyPalette: FairyPalette,
  commandBar,
  databaseSearch,
  analysisOpen,
  analysisMounted,
  analysisProps,
  previousMove,
  pieceStyle,
  pieceImages,
  pieceError,
  selectedPiece,
  onKeyboardPick,
  onSelectPiece,
  boardTools,
  positionDetails
}: Props) {
  const panelRef = usePanelCloseMotion(analysisOpen, analysisProps.closing);

  const paletteProps = {
    onKeyboardPick,
    selectedPiece,
    onSelect: onSelectPiece
  };

  return (
    <div ref={panelRef} className={styles.editorPanel}>
      <div className={styles.editorCommandbarPanel}>
        <div className={styles.editorCommandbarRow}>{commandBar}</div>
        <div className={styles.editorCommandbarSeparator} />
      </div>

      <div className={styles.editorPanelBody}>
        {(analysisMounted || analysisOpen) && (
          <Suspense
            fallback={
              analysisOpen && (
                <p role="status" className={styles.editorAnalysisLoading}>
                  Loading analysis…
                </p>
              )
            }
          >
            {variant === 'fairy' ? (
              <PopeyeAnalysisPanel
                {...analysisProps}
                previousMove={previousMove}
              />
            ) : (
              <StockfishAnalysisPanel {...analysisProps} />
            )}
          </Suspense>
        )}
        {!analysisOpen && (
          <>
            <div className={styles.editorPalette}>
              {variant === 'standard' && (
                <h2 className={styles.editorPaletteTitle}>Piece Palette</h2>
              )}
              {FairyPalette ? (
                <FairyPalette pieceStyle={pieceStyle} {...paletteProps} />
              ) : (
                <PiecePalette pieceImages={pieceImages} {...paletteProps} />
              )}
              {pieceError && (
                <p role="alert" className={styles.editorPieceError}>
                  {pieceError}. Reload to try again.
                </p>
              )}
            </div>
            {boardTools}
            <div className={styles.editorPosition}>
              <Checkbox
                checked={analysisProps.rulesEnabled}
                onChange={(event) =>
                  analysisProps.onRulesChange(event.currentTarget.checked)
                }
                label="Enforce chess rules"
                className={styles.editorRules}
              />
              {positionDetails}
            </div>
            <div className={styles.editorDbSearch}>{databaseSearch}</div>
          </>
        )}
      </div>
    </div>
  );
}
