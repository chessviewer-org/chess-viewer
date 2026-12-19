import { useCallback, useState } from 'react';

import { validateFENDetailed } from '@/lib/chess/fenParser';
import type { Notify } from '@/lib/engines/core/types';
import { parsePopeye, popeyeStipulation } from '@/lib/popeye/document';

export interface CollectionProblem {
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
      label: `${number} Cannot be shown`,
      error: errorMessage ?? 'Invalid problem.'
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
    (next: ProblemCollection, index: number) => {
      const problem = next.problems[index];
      if (!problem) return;
      setCollection({ ...next, index });
      if (problem.error)
        notify(
          `Problem ${index + 1} cannot be shown: ${problem.error}`,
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
      show({ name, problems, index: 0 }, Math.max(first, 0));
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
