import { LATEX_PACKAGE_META } from '@chessviewer-org/chess-viewer';
import { memo, useCallback, useMemo, useState } from 'react';

import { FENInputField } from '@/components/features/Fen/components/FENInputField';
import { PaperBoard } from '@/pages/LatexPage/components/PaperBoard';
import { StudioBoard } from '@/pages/LatexPage/components/StudioBoard';
import type { LatexProjectActions } from '@/pages/LatexPage/hooks/useLatexProject';
import { effectiveCaptionStyle } from '@/pages/LatexPage/utils/captionStyles';
import { readFenFromClipboard } from '@/pages/LatexPage/utils/clipboardFen';
import {
  boardPreviewPosition,
  positionWarnings,
  splitPopeyeCredits,
  type StudioPosition,
  type StudioSettings,
  usableFen
} from '@/pages/LatexPage/utils/latexProject';
import { Segmented } from '@/shared/ui/form/Segmented';
import { Switch } from '@/shared/ui/Switch';
import { positionPieceCounts } from '@/shared/utils/boardCells';
import { parseFEN } from '@/shared/utils/fenParser';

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
  const [boardView, setBoardView] = useState<'edit' | 'print'>('edit');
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

  const boardSwitch = (
    <Segmented
      label="Board view"
      value={boardView}
      onChange={setBoardView}
      options={[
        { value: 'edit', label: 'Edit board' },
        { value: 'print', label: 'Print preview' }
      ]}
    />
  );
  const pieceCounter = counts && (
    <p className={styles.pieceCounts}>
      White {counts.white} · Black {counts.black}
      {counts.neutral > 0 && ` · Neutral ${counts.neutral}`}
    </p>
  );
  const metadata = (
    <section className={styles.metadataCard} aria-labelledby="caption-title">
      <div className={styles.cardHead}>
        <h3 id="caption-title">Caption</h3>
        <ApplyToAllButton canShare={total > 1} onApplyToAll={applyShared} />
      </div>
      <div className={styles.metadata}>
        <MetadataFields
          position={position}
          settings={settings}
          style={style}
          patch={patch}
        />
        {meta.supportsFlip && (
          <div className={styles.flipRow}>
            <Switch
              label="Black at the bottom"
              checked={position.flipped}
              onChange={(flipped) => patch({ flipped })}
            />
          </div>
        )}
      </div>
    </section>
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
      />

      <div className={styles.positionSource}>
        <span className={styles.sectionLabel}>Position</span>
        <FENInputField
          key={id}
          fen={position.fen}
          onChange={handleFen}
          onPaste={() => void handlePaste()}
          allowBatch={false}
        />
      </div>

      <div
        className={styles.workspace}
        data-editing={boardView === 'edit' || undefined}
      >
        {boardView === 'edit' ? (
          <StudioBoard
            key={id}
            fen={position.fen}
            flipped={meta.supportsFlip && position.flipped}
            onChange={(fen) => actions.commitPosition(id, fen)}
            header={boardSwitch}
            footer={pieceCounter}
            sideContent={metadata}
          />
        ) : (
          <>
            <div className={styles.preview}>
              {boardSwitch}
              <PaperBoard
                {...boardPreviewPosition(position)}
                latexPackage={settings.latexPackage}
                showCoords={settings.showCoords}
                alt={`Diagram ${number} as printed`}
                className={styles.board}
              />
              {pieceCounter}
            </div>
            {metadata}
          </>
        )}
      </div>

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
    </section>
  );
});
