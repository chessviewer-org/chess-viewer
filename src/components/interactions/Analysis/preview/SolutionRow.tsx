import { ChevronDown } from '@/assets/icons';
import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import type { SolutionLine } from '@/engines/core/types';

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

export function EmptySolutionRow({
  index,
  text
}: {
  index: number;
  text: string | null;
}) {
  return (
    <div className={styles.solution} data-solution-slot={index + 1}>
      <div
        className={styles.solutionHeader}
        data-solution-row=""
        aria-hidden={text === null}
      >
        {text !== null && <span className={styles.lineText}>{text}</span>}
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
        <span className={styles.twinLabel} title={`Twin ${twin}`}>
          {twin}
        </span>
      )}
      {solution.score !== undefined && (
        <span
          className={styles.lineScore}
          title={solution.score}
          aria-label={`Evaluation ${solution.score}`}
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
          aria-label={`Wrap analysis line ${index + 1}`}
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

  if (!solution.variations.length)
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
        aria-label={`Solution ${index + 1}, show variations`}
      >
        {header}
        <ChevronDown className={styles.chevron} />
      </summary>
      <div
        className={styles.variations}
        aria-label={`Variations for solution ${index + 1}`}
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
