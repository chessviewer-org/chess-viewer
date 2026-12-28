import { positionPieceCounts } from 'problemist/fairy';
import { parseFEN } from 'problemist/fairy';
import { LATEX_PACKAGE_META } from 'problemist/latex';
import { memo, useCallback, useMemo, useState } from 'react';

import { useViewState } from '@/lib/hooks/useViewState';
import { t } from '@/lib/language/translate';
import { FENInputField } from '@/modules/editor/Fen/components/FENInputField';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import { usableFen } from '@/modules/latex/project/fenCheck';
import { splitPopeyeCredits } from '@/modules/latex/project/positions';
import {
  type StudioPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { Switch } from '@/ui/Switch';
import { PaperBoard } from '@/views/latex/components/PaperBoard';
import { StudioBoard } from '@/views/latex/components/StudioBoard';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';
import { boardViewOf } from '@/views/latex/hooks/useStudioView';
import {
  boardPreviewPosition,
  positionWarnings
} from '@/views/latex/utils/boardPreview';
import { effectiveCaptionStyle } from '@/views/latex/utils/captionStyles';
import { readFenFromClipboard } from '@/views/latex/utils/clipboardFen';

import { ApplyToAllButton } from './ApplyToAllButton';
import { EditorToolbar } from './EditorToolbar';
import { MarksSection } from './MarksSection';
import { MetadataFields } from './MetadataFields';
import { NotesSection } from './NotesSection';
import { ProblemSection } from './ProblemSection';
import styles from './styles/diagram-editor.module.scss';

const WIDE_QUERY = '(min-width: 1024px)';

function isWide(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(WIDE_QUERY).matches;
}

interface DiagramEditorProps {
  position: StudioPosition;
  index: number;
  total: number;
  previousId: string | null;
  nextId: string | null;
  onBack: () => void;
  hiddenOnMobile: boolean;
  settings: StudioSettings;
  actions: LatexProjectActions;
  onNotify: (message: string) => void;
}

export const DiagramEditor = memo(function DiagramEditor({
  position,
  index,
  total,
  previousId,
  nextId,
  onBack,
  hiddenOnMobile,
  settings,
  actions,
  onNotify
}: DiagramEditorProps) {
  const number = index + 1;
  const meta = LATEX_PACKAGE_META[settings.latexPackage];
  const isDiagram = settings.latexPackage === 'diagram';
  const [wide] = useState(isWide);
  const [boardView, setBoardView] = useViewState(
    'cv_latex_board',
    'edit',
    boardViewOf
  );
  const style = effectiveCaptionStyle(
    settings.latexPackage,
    position.captionStyle ?? settings.captionStyle
  );
  const isGame = style === 'game';
  const counts = useMemo(() => {
    const fen = usableFen(position.fen);
    return fen ? positionPieceCounts(parseFEN(fen)) : null;
  }, [position.fen]);
  const { squares, rings, arrows } = position;
  const warnings = useMemo(
    () => positionWarnings({ squares, rings, arrows }),
    [squares, rings, arrows]
  );

  const { cards, setCards } = useHistoryStore();
  const { id } = position;
  const patch = useCallback(
    (change: Partial<StudioPosition>) => actions.updatePosition(id, change),
    [actions, id]
  );
  const handleFen = useCallback(
    (next: string) => {
      const { fen, credits } = splitPopeyeCredits(next);
      patch({ ...credits, fen });
    },
    [patch]
  );
  const handlePaste = useCallback(async () => {
    const result = await readFenFromClipboard();
    if (result.ok) handleFen(result.fen);
    else onNotify(result.reason);
  }, [handleFen, onNotify]);

  const applyShared = () => {
    actions.applyToAll(
      isGame
        ? { event: position.event, date: position.date }
        : {
            author: position.author,
            source: position.source,
            award: position.award,
            stipulation: position.stipulation,
            remark: position.remark
          }
    );
  };

  const pieceCounter = counts && (
    <p className={styles.pieceCounts}>
      {t('White {white} · Black {black}', {
        white: counts.white,
        black: counts.black
      })}
      {counts.neutral > 0 &&
        ` · ${t('Neutral {neutral}', { neutral: counts.neutral })}`}
    </p>
  );
  const properties = (
    <div className={styles.properties}>
      <section className={styles.group} aria-labelledby="caption-title">
        <div className={styles.groupHead}>
          <h3 id="caption-title">{t('Caption')}</h3>
          <ApplyToAllButton canShare={total > 1} onApplyToAll={applyShared} />
        </div>
        <MetadataFields
          position={position}
          settings={settings}
          style={style}
          patch={patch}
        />
        {meta.supportsFlip && (
          <Switch
            label={t('Black at the bottom')}
            checked={position.flipped}
            onChange={(flipped) => patch({ flipped })}
          />
        )}
      </section>
      {!isGame && (
        <ProblemSection position={position} open={wide} patch={patch} />
      )}
      <NotesSection
        position={position}
        open={wide}
        isDiagram={isDiagram}
        isGame={isGame}
        solutionsPrinted={settings.solutions}
        patch={patch}
      />
      <MarksSection
        position={position}
        open={wide}
        supported={meta.supportsMarks}
        warnings={warnings}
        patch={patch}
      />
    </div>
  );

  return (
    <section
      aria-labelledby="diagram-editor-title"
      className={styles.editor}
      data-mobile-hidden={hiddenOnMobile || undefined}
    >
      <EditorToolbar
        number={number}
        total={total}
        previousId={previousId}
        nextId={nextId}
        positionId={id}
        actions={actions}
        onBack={onBack}
        view={boardView}
        onViewChange={setBoardView}
      />

      <div className={styles.positionSource}>
        <FENInputField
          key={id}
          fen={position.fen}
          cards={cards}
          setCards={setCards}
          onNotification={onNotify}
          onChange={handleFen}
          onPaste={() => void handlePaste()}
          allowBatch={false}
        />
      </div>

      <div className={styles.workspace}>
        {boardView === 'edit' ? (
          <StudioBoard
            key={id}
            fen={position.fen}
            flipped={meta.supportsFlip && position.flipped}
            onChange={(fen) => actions.commitPosition(id, fen)}
            footer={pieceCounter}
            sideContent={properties}
          />
        ) : (
          <>
            <div className={styles.boardColumn}>
              <PaperBoard
                {...boardPreviewPosition(position)}
                latexPackage={settings.latexPackage}
                showCoords={settings.showCoords}
                alt={t('Diagram {number} as printed', { number })}
                className={styles.board}
              />
              {pieceCounter}
            </div>
            {properties}
          </>
        )}
      </div>
    </section>
  );
});
