import { isFairyFEN } from 'problemist/fairy';

import type {
  BuildResult,
  LatexProject
} from '@/modules/latex/project/projectModel';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';
import type { PreviewView } from '@/views/latex/hooks/useStudioView';
import styles from '@/views/latex/styles/latex-page.module.scss';

import { PreviewPanel } from './PreviewPanel/PreviewPanel';
import { SettingsPanel } from './SettingsPanel/SettingsPanel';

interface DocumentWorkspaceProps {
  project: LatexProject;
  build: BuildResult;
  actions: LatexProjectActions;
  view: PreviewView;
  onViewChange: (view: PreviewView) => void;
}

export function DocumentWorkspace({
  project,
  build,
  actions,
  view,
  onViewChange
}: DocumentWorkspaceProps) {
  return (
    <div className={styles.documentWorkspace}>
      <SettingsPanel
        fairyPosition={project.positions.some(({ fen }) => isFairyFEN(fen))}
        settings={project.settings}
        onChange={actions.updateSettings}
      />
      <PreviewPanel
        build={build}
        positions={project.positions}
        settings={project.settings}
        view={view}
        onViewChange={onViewChange}
      />
    </div>
  );
}
