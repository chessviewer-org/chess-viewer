import {
  type ComponentProps,
  type ComponentType,
  type ReactNode,
  Suspense
} from 'react';

import type { PreviousMove } from '@/lib/engines/popeye/moves';
import { t } from '@/lib/language/translate';
import { lazyPanel } from '@/lib/platform/lazyPanel';
import type { BoardCell } from '@/lib/types';
import { PiecePalette } from '@/modules/board/PiecePalette/PiecePalette';
import { usePanelCloseMotion } from '@/modules/editor/hooks/usePanelCloseMotion';
import { usePanelFit } from '@/modules/editor/hooks/usePanelFit';
import styles from '@/modules/editor/styles/chess-editor.module.scss';
import type { FairySymbolPaletteProps } from '@/modules/fairy/SymbolPalette/FairySymbolPalette';
import { Checkbox } from '@/ui/Checkbox';

const { Component: PopeyeAnalysisPanel } = lazyPanel(
  'popeye',
  () =>
    import('@/modules/analysis/components/PopeyeAnalysisPanel').then(
      (module) => module.PopeyeAnalysisPanel
    ),
  () =>
    import('@/modules/analysis/session/popeye').then(({ popeyeEvaluations }) =>
      popeyeEvaluations.prefetch()
    )
);
const { Component: StockfishAnalysisPanel } = lazyPanel(
  'stockfish',
  () =>
    import('@/modules/analysis/components/StockfishAnalysisPanel').then(
      (module) => module.StockfishAnalysisPanel
    ),
  () =>
    import('@/modules/analysis/session/stockfish').then(
      ({ stockfishEvaluations }) => stockfishEvaluations.prefetch()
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
  solverFen: string;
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
  solverFen,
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
  usePanelFit(panelRef, `${variant}:${analysisOpen}:${analysisMounted}`);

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
                  {t('Loading analysis…')}
                </p>
              )
            }
          >
            {variant === 'fairy' ? (
              <PopeyeAnalysisPanel
                {...analysisProps}
                previousMove={previousMove}
                solverFen={solverFen}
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
                <h2 className={styles.editorPaletteTitle}>
                  {t('Piece Palette')}
                </h2>
              )}
              {FairyPalette ? (
                <FairyPalette pieceStyle={pieceStyle} {...paletteProps} />
              ) : (
                <PiecePalette pieceImages={pieceImages} {...paletteProps} />
              )}
              {pieceError && (
                <p role="alert" className={styles.editorPieceError}>
                  {t('{problem}. Reload to try again.', {
                    problem: pieceError
                  })}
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
                label={t('Enforce chess rules')}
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
