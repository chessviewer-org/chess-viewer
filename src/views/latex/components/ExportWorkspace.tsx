import type {
  BuildResult,
  LatexProject
} from '@/modules/latex/project/projectModel';
import type { StudioFiles } from '@/views/latex/hooks/useStudioFiles';
import type { PreviewView } from '@/views/latex/hooks/useStudioView';
import styles from '@/views/latex/styles/latex-page.module.scss';

import { ExportCard } from './ExportCard/ExportCard';
import { PreviewPanel } from './PreviewPanel/PreviewPanel';

interface ExportWorkspaceProps {
  project: LatexProject;
  build: BuildResult;
  files: StudioFiles;
  view: PreviewView;
  onViewChange: (view: PreviewView) => void;
}

export function ExportWorkspace({
  project,
  build,
  files,
  view,
  onViewChange
}: ExportWorkspaceProps) {
  return (
    <div className={styles.exportWorkspace}>
      <ExportCard
        build={build}
        total={project.positions.length}
        settings={project.settings}
        fileName={files.fileName}
        downloadName={files.downloadName}
        onFileNameChange={files.setFileName}
        copied={files.copied}
        onCopy={files.handleCopy}
        onDownload={files.handleDownload}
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
