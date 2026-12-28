import { BookOpen } from '@/assets/icons';
import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import { useNavigate } from '@/lib/routing/hooks/useRouting';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import {
  LATEX_SOLUTION_LIMIT,
  stageLatexPositions
} from '@/modules/latex/latexHandoff';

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
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={styles.iconButton}
      disabled={disabled || !solution.trim()}
      aria-label={t('Send analysis to LaTeX solution')}
      title={t('Send analysis to LaTeX solution')}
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
            t(
              'Could not transfer the analysis. Browser storage is unavailable.'
            ),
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
