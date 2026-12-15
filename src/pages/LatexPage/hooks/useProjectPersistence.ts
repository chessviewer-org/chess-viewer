import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import {
  type LatexProject,
  saveProject
} from '@/pages/LatexPage/utils/latexProject';
import { storeProject } from '@/pages/LatexPage/utils/projectLibrary';
import { useLatestRef } from '@/shared/hooks/useLatestRef';
import { trackPendingWrite } from '@/shared/utils/pendingWrites';
import { reportStorageFailure } from '@/shared/utils/storageHealth';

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
    if (saved.current.positions.length) storeInLibrary(saved.current);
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
