import { useLocation } from 'wouter';

import { BookOpen } from '@/assets/icons';
import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import type { Notify } from '@/engines/core/types';
import {
  LATEX_SOLUTION_LIMIT,
  stageLatexPositions
} from '@/shared/utils/latexHandoff';

interface Props {
  fen: string;
  flipped: boolean;
  caption: string;
  solution: string;
  disabled: boolean;
  onNotify?: Notify | undefined;
}

export function SendToLatexButton({
  fen,
  flipped,
  caption,
  solution,
  disabled,
  onNotify
}: Props) {
  const [, navigate] = useLocation();
  return (
    <button
      type="button"
      className={styles.iconButton}
      disabled={disabled || !solution.trim()}
      aria-label="Send analysis to LaTeX solution"
      title="Send analysis to LaTeX solution"
      onClick={() => {
        if (solution.length > LATEX_SOLUTION_LIMIT) {
          onNotify?.(
            'This analysis exceeds the ' +
              LATEX_SOLUTION_LIMIT +
              '-character solution limit. Reduce the number of lines before sending.',
            'error'
          );
          return;
        }
        if (!stageLatexPositions([{ fen, flipped, caption, solution }])) {
          onNotify?.(
            'Could not transfer the analysis. Browser storage is unavailable.',
            'error'
          );
          return;
        }
        navigate('/latex');
      }}
    >
      <BookOpen className={styles.controlIcon} aria-hidden="true" />
    </button>
  );
}
