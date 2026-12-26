import { validateFENDetailed } from 'problemist/fairy';
import { parsePopeye, popeyeStipulation } from 'problemist/popeye';
import { useCallback, useState } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';

interface CollectionProblem {
  source: string;
  label: string;
  error: string | null;
}

export interface ProblemCollection {
  name: string;
  problems: readonly CollectionProblem[];
  index: number;
}

function describeProblem(source: string, index: number): CollectionProblem {
  const number = `${index + 1}.`;
  const { isValid, errorMessage } = validateFENDetailed(source);
  if (!isValid)
    return {
      source,
      label: `${number} ${t('Cannot be shown')}`,
      error: errorMessage ?? t('Invalid problem.')
    };
  const { commands } = parsePopeye(source);
  const value = (keyword: string) =>
    commands.find((command) => command.keyword === keyword)?.value;
  const details = [
    value('author'),
    value('title'),
    popeyeStipulation(commands)?.value
  ].filter(Boolean);
  return { source, label: [number, ...details].join(' '), error: null };
}

export function useProblemCollection(
  onPosition: (position: string) => void,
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
      else onPosition(problem.source);
    },
    [notify, onPosition]
  );

  const open = useCallback(
    (name: string, sources: readonly string[]) => {
      const problems = sources.map(describeProblem);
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
