import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { useLatestRef } from '@/lib/hooks/useLatestRef';
import { trackPendingWrite } from '@/lib/platform/pendingWrites';
import { reportStorageFailure } from '@/lib/platform/storageHealth';
import { storeProject } from '@/modules/latex/project/projectLibrary';
import {
  type LatexProject,
  saveProject
} from '@/views/latex/utils/latexProject';

const SAVE_DELAY_MS = 300;

function storeInLibrary(project: LatexProject) {
  storeProject(project).catch((error: unknown) =>
    reportStorageFailure('Could not store the LaTeX project', error)
  );
}

export function useProjectPersistence(project: LatexProject) {
  const latest = useLatestRef(project);
  const saved = useRef(project);

  const flush = useCallback(() => {
    if (saved.current === latest.current) return;
    if (saveProject(latest.current)) saved.current = latest.current;
    storeInLibrary(latest.current);
  }, [latest]);

  useEffect(() => {
    if (saved.current.positions.length > 0) storeInLibrary(saved.current);
  }, []);

  useEffect(() => {
    if (saved.current === project) return;
    const timer = setTimeout(flush, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [project, flush]);

  useLayoutEffect(() => {
    const untrack = trackPendingWrite(flush);
    return () => {
      untrack();
      flush();
    };
  }, [flush]);

  return { latest, flush };
}
