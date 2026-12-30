import { lazyPanel } from '@/lib/platform/lazyPanel';
import { whenIdle } from '@/lib/platform/whenIdle';
import { loadProject } from '@/modules/latex/project/projectStorage';

export const diagramEditor = lazyPanel('latex-editor', () =>
  import('./components/DiagramEditor/DiagramEditor').then(
    (module) => module.DiagramEditor
  )
);
export const documentWorkspace = lazyPanel('latex-document', () =>
  import('./components/DocumentWorkspace').then(
    (module) => module.DocumentWorkspace
  )
);
export const exportWorkspace = lazyPanel('latex-export', () =>
  import('./components/ExportWorkspace').then(
    (module) => module.ExportWorkspace
  )
);
export const addDiagramDialog = lazyPanel('latex-add-diagram', () =>
  import('./components/DiagramNavigator/AddDiagramDialog').then(
    (module) => module.AddDiagramDialog
  )
);
export const projectsDialog = lazyPanel('latex-projects', () =>
  import('./components/ProjectBar/ProjectsDialog').then(
    (module) => module.ProjectsDialog
  )
);

const LATER_PANELS = [
  diagramEditor,
  documentWorkspace,
  exportWorkspace,
  projectsDialog
];

async function loadPanels(): Promise<void> {
  await addDiagramDialog.load();
  await Promise.all(LATER_PANELS.map(({ load }) => load()));
}

export async function prepareStudio(): Promise<void> {
  whenIdle(() => void loadPanels().catch(() => {}));
  if (loadProject().positions.length > 0) await diagramEditor.load();
}
