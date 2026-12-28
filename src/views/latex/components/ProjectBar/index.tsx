import { type ChangeEvent, memo, Suspense, useRef, useState } from 'react';

import { Download, Library, Plus, Redo2, Undo2, Upload } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type { LatexProject } from '@/modules/latex/project/projectModel';
import { PageAction, PageHeader } from '@/ui/PageHeader/PageHeader';
import { projectsDialog } from '@/views/latex/studioPanels';

const { Component: ProjectsDialog } = projectsDialog;

interface ProjectBarProps {
  project: LatexProject;
  onOpenProject: (project: LatexProject) => void;
  canUndo: boolean;
  canRedo: boolean;
  canNew: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onOpen: (file: File) => void;
  onNew: () => void;
}

export const ProjectBar = memo(function ProjectBar({
  project,
  onOpenProject,
  canUndo,
  canRedo,
  canNew,
  onUndo,
  onRedo,
  onSave,
  onOpen,
  onNew
}: ProjectBarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = '';
    if (file) onOpen(file);
  };

  return (
    <PageHeader
      title={t('LaTeX Studio')}
      actions={
        <>
          <PageAction
            icon={<Undo2 aria-hidden="true" />}
            label={t('Undo')}
            disabled={!canUndo}
            onClick={onUndo}
          />
          <PageAction
            icon={<Redo2 aria-hidden="true" />}
            label={t('Redo')}
            disabled={!canRedo}
            onClick={onRedo}
          />
          <PageAction
            icon={<Library aria-hidden="true" />}
            label={t('Projects')}
            aria-label={t('Saved projects')}
            onClick={() => setLibraryOpen(true)}
          />
          <PageAction
            icon={<Upload aria-hidden="true" />}
            label={t('Open')}
            aria-label={t('Open project')}
            onClick={() => fileRef.current?.click()}
          />
          <PageAction
            icon={<Download aria-hidden="true" />}
            label={t('Save')}
            aria-label={t('Save project')}
            onClick={onSave}
          />
          <PageAction
            icon={<Plus aria-hidden="true" />}
            label={t('New')}
            aria-label={t('New project')}
            disabled={!canNew}
            onClick={onNew}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label={t('Open a LaTeX Studio project file')}
            onChange={handleFile}
          />
          {libraryOpen && (
            <Suspense fallback={null}>
              {' '}
              <ProjectsDialog
                current={project}
                onOpen={(next) => {
                  setLibraryOpen(false);
                  onOpenProject(next);
                }}
                onClose={() => setLibraryOpen(false)}
              />
            </Suspense>
          )}
        </>
      }
    />
  );
});
