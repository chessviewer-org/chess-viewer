import { memo, type ReactNode, useCallback, useMemo } from 'react';

import { Code2 } from '@/assets/icons';
import { ADVANCED_FEN_CONFIG } from '@/lib/chess/chessConstants';
import { t } from '@/lib/language/translate';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import { DisplayOptions } from '@/modules/appearance/BoardStyle/DisplayOptions';
import { BoardPreviewCanvas } from '@/modules/export/BoardPreviewCanvas';
import { stageLatexPositions } from '@/modules/latex/latexHandoff';
import type { useAdvancedFEN } from '@/views/advancedFen/hooks/useAdvancedFEN';
import columnStyles from '@/views/advancedFen/styles/interactive-board-column.module.scss';
import type { ExportFormat } from '@/views/advancedFen/types';
import { FORMAT_ORDER } from '@/views/advancedFen/utils/advancedExportHelpers';

import { PlaybackControls } from './PlaybackControls';

const { INTERVAL_OPTIONS, TABS } = ADVANCED_FEN_CONFIG;

const FORMAT_LABEL: Record<ExportFormat, string> = {
  jpeg: 'jpg',
  png: 'png',
  svg: 'svg'
};

function formatFormats(formats: ExportFormat[]): string {
  const labels = FORMAT_ORDER.filter((f) => formats.includes(f)).map(
    (f) => FORMAT_LABEL[f]
  );
  if (labels.length === 0) return '—';
  if (labels.length === 1) return labels[0] as string;
  return t('{first} and {second}', {
    first: labels.slice(0, -1).join(', '),
    second: labels.slice(-1).join('')
  });
}

function SummaryBadge({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={columnStyles.badge}>
      <span className={columnStyles.badgeLabel}>{label}</span>
      {children}
    </div>
  );
}

type AdvancedFENReturn = ReturnType<typeof useAdvancedFEN>;

interface InteractiveBoardColumnProps {
  state: AdvancedFENReturn['state'];
  handlers: AdvancedFENReturn['handlers'];
}

export const InteractiveBoardColumn = memo(function InteractiveBoardColumn({
  state,
  handlers
}: InteractiveBoardColumnProps) {
  const summaryParts = useMemo(() => {
    const sizeInput =
      state.boardSizePreset === 'custom'
        ? state.customBoardSizeInput
        : String(state.boardSizePreset);
    const size = `${sizeInput || '—'}cm`;
    const quality = `${state.exportQuality}x`;
    const formats = formatFormats(state.selectedFormats);
    const name =
      state.parsedNames[state.safeCurrentIndex] ||
      `Position-${state.safeCurrentIndex + 1}`;
    return { size, quality, formats, name };
  }, [
    state.boardSizePreset,
    state.customBoardSizeInput,
    state.exportQuality,
    state.selectedFormats,
    state.parsedNames,
    state.safeCurrentIndex
  ]);

  const navigate = useNavigate();
  const { validFens, isFlipped } = state;
  const openLatex = useCallback(() => {
    stageLatexPositions(validFens.map((fen) => ({ fen, flipped: isFlipped })));
    navigate('/latex');
  }, [validFens, isFlipped, navigate]);

  return (
    <div className={columnStyles.column}>
      <BoardPreviewCanvas
        fen={state.currentFen}
        lightSquare={state.theme.lightSquare}
        darkSquare={state.theme.darkSquare}
        pieceImages={state.pieceImages}
        piecesLoading={!state.isBoardReady}
        showCoords={state.showCoordsLocal}
        showThinFrame={state.showThinFrame}
        flipped={state.isFlipped}
      />

      {state.activeTab === TABS.EXPORT && (
        <div className={columnStyles.summary}>
          <SummaryBadge label={t('Size')}>
            <span className={columnStyles.summaryValue}>
              {summaryParts.size}
            </span>
          </SummaryBadge>
          <SummaryBadge label={t('Quality')}>
            <span className={columnStyles.summaryValue}>
              {summaryParts.quality}
            </span>
          </SummaryBadge>
          <SummaryBadge label={t('Format')}>
            <span className={columnStyles.summaryFormats}>
              {summaryParts.formats}
            </span>
          </SummaryBadge>
          <SummaryBadge label={t('Name')}>
            <span className={columnStyles.summaryName}>
              {summaryParts.name}
            </span>
          </SummaryBadge>
        </div>
      )}

      {state.validFens.length > 1 && (
        <div className={columnStyles.inset}>
          <PlaybackControls
            isPlaying={state.isPlaying}
            interval={state.intervalTime}
            showIntervalMenu={state.showIntervalMenu}
            intervalOptions={INTERVAL_OPTIONS.map((opt) => opt.value)}
            currentIndex={state.safeCurrentIndex}
            totalCount={state.validFens.length}
            onTogglePlay={handlers.handleTogglePlay}
            onSetInterval={handlers.handleSetIntervalTime}
            onToggleIntervalMenu={handlers.handleToggleIntervalMenu}
            onPrevious={handlers.handlePrevious}
            onNext={handlers.handleNext}
          />
        </div>
      )}

      <div className={columnStyles.inset}>
        <button
          type="button"
          onClick={openLatex}
          disabled={validFens.length === 0}
          className={columnStyles.latexButton}
        >
          <Code2 className={columnStyles.latexIcon} aria-hidden="true" />
          {validFens.length > 1
            ? t('Open all {count} in LaTeX Studio', { count: validFens.length })
            : t('Open in LaTeX Studio')}
        </button>
      </div>

      {state.activeTab === TABS.PREVIEW && (
        <div className={columnStyles.insetSpaced}>
          <DisplayOptions
            showCoords={state.showCoordsLocal}
            setShowCoords={handlers.setShowCoordsLocal}
            showThinFrame={state.showThinFrame}
            setShowThinFrame={handlers.setShowThinFrame}
            applyToAll={state.isChained}
            setApplyToAll={handlers.setIsChained}
            hideLabel={true}
          />
        </div>
      )}
    </div>
  );
});

InteractiveBoardColumn.displayName = 'InteractiveBoardColumn';
