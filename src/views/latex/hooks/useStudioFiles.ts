import { useCallback, useState } from 'react';

import { useCopyToClipboard } from '@/lib/hooks/useDom';
import { t } from '@/lib/language/translate';
import { saveBlob } from '@/lib/platform/saveBlob';
import { toSafeName } from '@/lib/utils/safeFileName';
import { newProjectId } from '@/modules/latex/project/positions';
import {
  type BuildResult,
  type LatexProject
} from '@/modules/latex/project/projectModel';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/views/latex/utils/projectFile';

import type { LatexProjectActions } from './useLatexProject';

const DEFAULT_FILE_NAME = 'chess-diagrams';
const PROJECT_FILE_NAME = 'latex-studio-project';

interface Params {
  project: LatexProject;
  build: BuildResult | null;
  actions: LatexProjectActions;
  error: (message: string) => void;
  onOpened: () => void;
  onNew: () => void;
}

export type StudioFiles = ReturnType<typeof useStudioFiles>;

export function useStudioFiles({
  project,
  build,
  actions,
  error,
  onOpened,
  onNew
}: Params) {
  const [fileName, setFileName] = useState(DEFAULT_FILE_NAME);
  const downloadName = toSafeName(fileName, DEFAULT_FILE_NAME);
  const [copied, copy] = useCopyToClipboard();
  const code = build?.code;

  const handleCopy = useCallback(() => {
    if (!code) return;
    copy(code);
  }, [code, copy]);

  const handleDownload = useCallback(() => {
    if (!code) return;
    saveBlob(
      new Blob([code], { type: 'application/x-tex;charset=utf-8' }),
      downloadName,
      'tex'
    );
  }, [code, downloadName]);

  const handleSave = useCallback(() => {
    saveBlob(
      new Blob([serializeProject(project)], { type: 'application/json' }),
      PROJECT_FILE_NAME,
      'json'
    );
  }, [project]);

  const handleOpen = useCallback(
    async (file: File) => {
      if (file.size > PROJECT_FILE_MAX_BYTES) {
        error(t('That file is too large to be a LaTeX Studio project.'));
        return;
      }
      const imported = await file
        .text()
        .then(parseProjectFile)
        .catch(() => null);
      if (!imported) {
        error(t('That file is not a LaTeX Studio project.'));
        return;
      }
      actions.openProject({ ...imported, id: newProjectId() });
      onOpened();
    },
    [actions, error, onOpened]
  );

  const handleNew = useCallback(() => {
    actions.newProject();
    onNew();
  }, [actions, onNew]);

  return {
    fileName,
    downloadName,
    setFileName,
    copied,
    handleCopy,
    handleDownload,
    handleSave,
    handleOpen,
    handleNew
  };
}
