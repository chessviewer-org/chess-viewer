import { ChevronDown } from '@/assets/icons';
import type { SolutionLine } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';

import { type LineContext, MoveLine } from './MoveLine';

interface Props {
  index: number;
  solution: SolutionLine;
  twin: string | undefined;
  wrappable: boolean;
  expanded: boolean;
  onToggleWrap: () => void;
  line: LineContext;
}

interface EmptySolutionRowProps {
  index: number;
  text: string | null;
}

export function EmptySolutionRow({ index, text }: EmptySolutionRowProps) {
  return (
    <div className={styles.solution} data-solution-slot={index + 1} data-empty>
      <div
        className={styles.solutionHeader}
        data-solution-row=""
        aria-hidden={text === null}
      >
        {text !== null && (
          <span className={styles.lineText} data-native>
            {text}
          </span>
        )}
      </div>
    </div>
  );
}

export function SolutionRow({
  index,
  solution,
  twin,
  wrappable,
  expanded,
  onToggleWrap,
  line
}: Props) {
  const headerClass = [
    styles.solutionHeader,
    solution.score !== undefined && styles.solutionScored,
    twin && styles.solutionTwin,
    expanded && styles.solutionExpanded
  ]
    .filter(Boolean)
    .join(' ');

  const header = (
    <>
      {twin && (
        <span className={styles.twinLabel} title={t('Twin {twin}', { twin })}>
          {twin}
        </span>
      )}
      {solution.score !== undefined && (
        <span
          className={styles.lineScore}
          title={solution.score}
          aria-label={t('Evaluation {score}', { score: solution.score })}
        >
          {solution.score}
        </span>
      )}
      <MoveLine
        solutionId={solution.id}
        text={solution.key}
        moves={solution.moves}
        {...line}
      />
      {wrappable && (
        <button
          type="button"
          className={styles.wrapToggle}
          aria-label={t('Wrap analysis line {number}', { number: index + 1 })}
          aria-pressed={expanded}
          onClick={(event) => {
            event.stopPropagation();
            line.hideFocus();
            onToggleWrap();
          }}
        >
          <ChevronDown />
        </button>
      )}
    </>
  );

  if (solution.variations.length === 0)
    return (
      <div className={styles.solution} data-solution-slot={index + 1}>
        <div className={headerClass} data-solution-row="">
          {header}
        </div>
      </div>
    );

  return (
    <details className={styles.solution} data-solution-slot={index + 1}>
      <summary
        className={headerClass}
        data-solution-row=""
        aria-label={t('Solution {number}, show variations', {
          number: index + 1
        })}
      >
        {header}
        <ChevronDown className={styles.chevron} />
      </summary>
      <div
        className={styles.variations}
        aria-label={t('Variations for solution {number}', {
          number: index + 1
        })}
      >
        {solution.variations.map((variation) => (
          <div
            key={variation.id}
            className={styles.variation}
            data-solution-row=""
          >
            <MoveLine
              solutionId={solution.id}
              variationId={variation.id}
              text={variation.text}
              moves={variation.moves}
              {...line}
            />
          </div>
        ))}
      </div>
    </details>
  );
}
