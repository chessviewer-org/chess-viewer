import { useMemo, useState } from 'react';

import type { LatexProject } from '@/pages/LatexPage/utils/latexProject';

export const PAGE_SIZE = 8;

interface ManualPage {
  page: number;
  anchor: string;
}

export function useDiagramList(project: LatexProject, query: string) {
  const [manual, setManual] = useState<ManualPage | null>(null);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const indexed = project.positions.map((position, index) => ({
      position,
      index
    }));
    if (!needle) return indexed;
    return indexed.filter(({ position }) =>
      [
        position.fen,
        position.caption,
        position.author,
        position.source,
        position.stipulation,
        position.white,
        position.black,
        position.event,
        position.date
      ].some((field) => field.toLowerCase().includes(needle))
    );
  }, [project.positions, query]);

  const anchor = `${project.selectedId}|${query}`;
  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const selectedAt = matches.findIndex(
    ({ position }) => position.id === project.selectedId
  );
  const followPage = selectedAt < 0 ? 0 : Math.floor(selectedAt / PAGE_SIZE);
  const page = Math.min(
    manual?.anchor === anchor ? manual.page : followPage,
    pageCount - 1
  );

  return {
    matches,
    shown: matches.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    page,
    pageCount,
    goToPage: (next: number) => setManual({ page: next, anchor })
  };
}
