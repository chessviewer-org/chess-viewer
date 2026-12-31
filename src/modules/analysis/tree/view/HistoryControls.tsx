import type { ReactNode } from 'react';

import { ChevronLeft, ChevronRight } from '@/assets/icons';
import { ChevronFirst, ChevronLast } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import { historyTargets } from '@/modules/analysis/tree/navigation';
import type { PlayedGame } from '@/modules/analysis/tree/nodes';

interface Props {
  tree: AnalysisTree;
  game: PlayedGame;
  onSelect: (id: number) => void;
}

interface StepProps {
  target: number | undefined;
  label: string;
  title?: string;
  onSelect: Props['onSelect'];
  children: ReactNode;
}

function StepButton({
  target,
  label,
  title = label,
  onSelect,
  children
}: StepProps) {
  return (
    <button
      type="button"
      disabled={target === undefined}
      onClick={() => {
        if (target !== undefined) onSelect(target);
      }}
      aria-label={label}
      title={title}
    >
      {children}
    </button>
  );
}

export function HistoryControls({ tree, game, onSelect }: Props) {
  const { start, previous, next, end } = historyTargets(tree, game);
  return (
    <nav
      dir="ltr"
      className={styles.historyControls}
      aria-label={t('Navigate analysis moves')}
    >
      <StepButton
        target={start}
        label={t('Go to starting position')}
        title={t('Starting position')}
        onSelect={onSelect}
      >
        <ChevronFirst />
      </StepButton>
      <StepButton
        target={previous}
        label={t('Previous move')}
        onSelect={onSelect}
      >
        <ChevronLeft />
      </StepButton>
      <StepButton target={next} label={t('Next move')} onSelect={onSelect}>
        <ChevronRight />
      </StepButton>
      <StepButton
        target={end}
        label={t('Go to end of main line')}
        title={t('End of main line')}
        onSelect={onSelect}
      >
        <ChevronLast />
      </StepButton>
    </nav>
  );
}
