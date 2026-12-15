import { useCallback, useState } from 'react';

import {
  type BuildResult,
  type LatexProject,
  newProjectId
} from '@/pages/LatexPage/utils/latexProject';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/pages/LatexPage/utils/projectFile';
import { useCopyToClipboard } from '@/shared/hooks/useDOM';
import { toSafeName } from '@/shared/utils/safeFileName';
import { saveBlob } from '@/shared/utils/saveBlob';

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
        error('That file is too large to be a LaTeX Studio project.');
        return;
      }
      const imported = await file
        .text()
        .then(parseProjectFile)
        .catch(() => null);
      if (!imported) {
        error('That file is not a LaTeX Studio project.');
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
