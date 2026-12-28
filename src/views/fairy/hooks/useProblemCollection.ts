import { validateFENDetailed } from 'problemist/fairy';
import { parsePopeye, popeyeStipulation } from 'problemist/popeye';
import { useCallback, useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';

export interface ImportedProblem {
  source: string;
  marks: string;
  olive: string | null;
  error: string | null;
}

interface CollectionProblem extends ImportedProblem {
  label: string;
}

export interface ProblemCollection {
  name: string;
  problems: readonly CollectionProblem[];
  index: number;
}

function describeProblem(
  problem: ImportedProblem,
  index: number
): CollectionProblem {
  const { source, error } = problem;
  const number = `${index + 1}.`;
  const { isValid, errorMessage } = validateFENDetailed(source);
  if (error || !isValid)
    return {
      ...problem,
      label: `${number} ${t('Cannot be shown')}`,
      error: error ?? errorMessage ?? t('Invalid problem.')
    };
  const { commands } = parsePopeye(source);
  const value = (keyword: string) =>
    commands.find((command) => command.keyword === keyword)?.value;
  const details = [
    value('author'),
    value('title'),
    popeyeStipulation(commands)?.value
  ].filter(Boolean);
  return { ...problem, label: [number, ...details].join(' '), error: null };
}

export function useProblemCollection(
  onProblem: (problem: ImportedProblem) => void,
  notify: Notify
) {
  const [collection, setCollection] = useState<ProblemCollection | null>(null);

  const show = useCallback(
    ({ name, problems }: Omit<ProblemCollection, 'index'>, index: number) => {
      const problem = problems[index];
      if (!problem) return;
      setCollection({ name, problems, index });
      if (problem.error)
        notify(
          t('Problem {number} cannot be shown: {reason}', {
            number: index + 1,
            reason: problem.error
          }),
          'error'
        );
      else onProblem(problem);
    },
    [notify, onProblem]
  );

  const open = useCallback(
    (name: string, imported: readonly ImportedProblem[]) => {
      const problems = imported.map(describeProblem);
      const first = problems.findIndex((problem) => !problem.error);
      show({ name, problems }, Math.max(first, 0));
    },
    [show]
  );

  const select = useCallback(
    (index: number) => {
      if (collection) show(collection, index);
    },
    [collection, show]
  );

  const close = useCallback(() => setCollection(null), []);

  return { collection, open, select, close };
}
