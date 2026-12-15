import { memo, useMemo } from 'react';

import { AlertCircle, ChevronRight } from '@/assets/icons';
import { PaperBoard } from '@/pages/LatexPage/components/PaperBoard';
import {
  boardPreviewPosition,
  fenProblem,
  type StudioPosition,
  type StudioSettings
} from '@/pages/LatexPage/utils/latexProject';
import { captionContext } from '@/pages/LatexPage/utils/previewCaption';
import { Checkbox } from '@/shared/ui/Checkbox';

import styles from './styles/diagram-navigator.module.scss';

interface DiagramRowProps {
  position: StudioPosition;
  index: number;
  selected: boolean;
  checked: boolean;
  onCheck: (id: string) => void;
  settings: StudioSettings;
  onSelect: (id: string) => void;
}

function joined(parts: string[], separator: string): string {
  return parts.filter(Boolean).join(separator);
}

export const DiagramRow = memo(function DiagramRow({
  position,
  index,
  selected,
  checked,
  onCheck,
  settings,
  onSelect
}: DiagramRowProps) {
  const problem = useMemo(() => fenProblem(position.fen), [position.fen]);
  const context = useMemo(() => captionContext(position.fen), [position.fen]);
  const isGame = (position.captionStyle ?? settings.captionStyle) === 'game';
  const title =
    (isGame
      ? joined([position.white, position.black], ' – ')
      : position.caption || position.author) || `Diagram ${index + 1}`;
  const counts = context.counts;
  const count = counts
    ? `(${joined([String(counts.white), String(counts.black), counts.neutral ? String(counts.neutral) : ''], '+')})`
    : '';
  const lines = isGame
    ? [joined([position.event, position.date], ' · '), position.caption]
    : [
        joined(
          [position.caption ? position.author : '', position.source],
          ' · '
        ),
        joined([position.award, position.remark], ' · '),
        context.composition.join(' · ')
      ];
  const details = lines.filter(Boolean);

  return (
    <li className={styles.row}>
      <Checkbox
        checked={checked}
        onChange={() => onCheck(position.id)}
        label={
          <span className={styles.srOnly}>Select diagram {index + 1}</span>
        }
      />
      <button
        type="button"
        onClick={() => onSelect(position.id)}
        aria-current={selected ? 'true' : undefined}
        className={styles.rowButton}
      >
        <span className={styles.rowNumber}>{index + 1}</span>
        <PaperBoard
          {...boardPreviewPosition(position)}
          latexPackage={settings.latexPackage}
          showCoords={settings.showCoords}
          alt=""
          plain
          className={styles.thumbnail}
        />
        <span className={styles.rowContent}>
          <span className={styles.rowTitle} title={title}>
            {title}
          </span>
          {problem ? (
            <span className={styles.rowDetails} data-invalid="" title={problem}>
              <AlertCircle className={styles.statusIcon} aria-hidden="true" />
              <span>{problem}</span>
            </span>
          ) : (
            <>
              <span className={styles.rowFacts}>
                {position.stipulation && !isGame && (
                  <span className={styles.stipulation}>
                    {position.stipulation}
                  </span>
                )}
                {count && <span className={styles.pieceCount}>{count}</span>}
                <span className={styles.toMove}>{context.toMove}</span>
              </span>
              {details.length ? (
                details.map((line) => (
                  <span key={line} className={styles.rowDetails} title={line}>
                    <span>{line}</span>
                  </span>
                ))
              ) : (
                <span className={styles.rowDetails}>
                  <span>No credits yet</span>
                </span>
              )}
            </>
          )}
        </span>
        <ChevronRight className={styles.rowArrow} aria-hidden="true" />
      </button>
    </li>
  );
});
