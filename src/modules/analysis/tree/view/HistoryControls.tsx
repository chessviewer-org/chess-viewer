import type { ReactNode } from 'react';

import { ChevronLeft, ChevronRight } from '@/assets/icons';
import { ChevronFirst, ChevronLast } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import {
  mainlineEndNode,
  nextLineNode
} from '@/modules/analysis/tree/navigation';
import { currentNode, parentNode } from '@/modules/analysis/tree/nodes';

interface Props {
  tree: AnalysisTree;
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

export function HistoryControls({ tree, onSelect }: Props) {
  const previous = parentNode(tree, currentNode(tree))?.id;
  const last = mainlineEndNode(tree);
  return (
    <nav
      dir="ltr"
      className={styles.historyControls}
      aria-label={t('Navigate analysis moves')}
    >
      <StepButton
        target={previous === undefined ? undefined : 0}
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
      <StepButton
        target={nextLineNode(tree)}
        label={t('Next move')}
        onSelect={onSelect}
      >
        <ChevronRight />
      </StepButton>
      <StepButton
        target={tree.current === last ? undefined : last}
        label={t('Go to end of main line')}
        title={t('End of main line')}
        onSelect={onSelect}
      >
        <ChevronLast />
      </StepButton>
    </nav>
  );
}
