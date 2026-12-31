import {
  type ChangeEvent,
  type ReactNode,
  Suspense,
  useRef,
  useState
} from 'react';

import { Download, Library, Plus, Redo2, Undo2, Upload } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type { LatexProject } from '@/modules/latex/project/projectModel';
import { PageActionMenu } from '@/ui/PageHeader/PageActionMenu';
import { PageAction, PageHeader } from '@/ui/PageHeader/PageHeader';
import { projectsDialog } from '@/views/latex/studioPanels';

const { Component: ProjectsDialog } = projectsDialog;

interface ProjectBarProps {
  project: LatexProject;
  tabs: ReactNode;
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

export function ProjectBar({
  project,
  tabs,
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
      tabs={tabs}
      actions={
        <>
          <PageAction
            icon={<Undo2 aria-hidden="true" />}
            label={t('Undo')}
            compact
            disabled={!canUndo}
            onClick={onUndo}
          />
          <PageAction
            icon={<Redo2 aria-hidden="true" />}
            label={t('Redo')}
            compact
            disabled={!canRedo}
            onClick={onRedo}
          />
          <PageActionMenu
            icon={<Library aria-hidden="true" />}
            label={t('Projects')}
            hint={t('Projects')}
            wide
            items={[
              {
                id: 'new',
                icon: <Plus aria-hidden="true" />,
                label: t('New project'),
                disabled: !canNew,
                onSelect: onNew
              },
              {
                id: 'open',
                icon: <Upload aria-hidden="true" />,
                label: t('Open project'),
                onSelect: () => fileRef.current?.click()
              },
              {
                id: 'save',
                icon: <Download aria-hidden="true" />,
                label: t('Save project'),
                onSelect: onSave
              },
              {
                id: 'library',
                icon: <Library aria-hidden="true" />,
                label: t('Saved projects'),
                onSelect: () => setLibraryOpen(true)
              }
            ]}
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
}
