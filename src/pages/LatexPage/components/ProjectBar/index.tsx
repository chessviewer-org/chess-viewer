import { type ChangeEvent, memo, useRef, useState } from 'react';

import { Download, Library, Plus, Redo2, Undo2, Upload } from '@/assets/icons';
import type { LatexProject } from '@/pages/LatexPage/utils/latexProject';
import { PageAction, PageHeader } from '@/shared/ui/PageHeader/PageHeader';

import { ProjectsDialog } from './ProjectsDialog';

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
      title="LaTeX Studio"
      description="Turn FEN positions into print-ready LaTeX for books, articles and problem collections. Everything stays in your browser."
      actions={
        <>
          <PageAction
            icon={<Undo2 aria-hidden="true" />}
            label="Undo"
            disabled={!canUndo}
            onClick={onUndo}
          />
          <PageAction
            icon={<Redo2 aria-hidden="true" />}
            label="Redo"
            disabled={!canRedo}
            onClick={onRedo}
          />
          <PageAction
            icon={<Library aria-hidden="true" />}
            label="Projects"
            aria-label="Saved projects"
            onClick={() => setLibraryOpen(true)}
          />
          <PageAction
            icon={<Upload aria-hidden="true" />}
            label="Open"
            aria-label="Open project"
            onClick={() => fileRef.current?.click()}
          />
          <PageAction
            icon={<Download aria-hidden="true" />}
            label="Save"
            aria-label="Save project"
            onClick={onSave}
          />
          <PageAction
            icon={<Plus aria-hidden="true" />}
            label="New"
            aria-label="New project"
            disabled={!canNew}
            onClick={onNew}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label="Open a LaTeX Studio project file"
            onChange={handleFile}
          />
          {libraryOpen && (
            <ProjectsDialog
              current={project}
              onOpen={(next) => {
                setLibraryOpen(false);
                onOpenProject(next);
              }}
              onClose={() => setLibraryOpen(false)}
            />
          )}
        </>
      }
    />
  );
});
