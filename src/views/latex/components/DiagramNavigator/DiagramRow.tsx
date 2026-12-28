import { memo, useMemo } from 'react';

import { AlertCircle } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { fenProblem } from '@/modules/latex/project/fenCheck';
import {
  type StudioPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { Checkbox } from '@/ui/Checkbox';
import { PaperBoard } from '@/views/latex/components/PaperBoard';
import { boardPreviewPosition } from '@/views/latex/utils/boardPreview';
import { captionContext } from '@/views/latex/utils/previewCaption';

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
  const credit = isGame
    ? joined([position.white, position.black], ' – ')
    : position.caption || position.author;
  const title = credit || t('Diagram {number}', { number: index + 1 });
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
  const detail = lines.find(Boolean);

  return (
    <li className={styles.row}>
      <Checkbox
        checked={checked}
        onChange={() => onCheck(position.id)}
        label={
          <span className={styles.srOnly}>
            {t('Select diagram {number}', { number: index + 1 })}
          </span>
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
                <span className={styles.toMove}>{t(context.toMove)}</span>
              </span>
              <span className={styles.rowDetails} title={detail}>
                <span>{detail ?? (credit ? '' : t('No credits yet'))}</span>
              </span>
            </>
          )}
        </span>
      </button>
    </li>
  );
});
