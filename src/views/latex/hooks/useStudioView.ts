import { useCallback } from 'react';

import {
  oneOf,
  pageIndex,
  recordOf,
  useViewState
} from '@/lib/hooks/useViewState';
import { isRecord, safeJSONParse } from '@/lib/utils/json';
import { LATEX_HANDOFF_KEY } from '@/modules/latex/latexHandoff';

const STUDIO_VIEW_KEY = 'cv_latex_view';

const studioTab = oneOf(['diagrams', 'document', 'export'], 'diagrams');
const previewMode = oneOf(['preview', 'code'], 'preview');
export const boardViewOf = oneOf(['edit', 'print'], 'edit');

type StudioTab = ReturnType<typeof studioTab>;
export type PreviewMode = ReturnType<typeof previewMode>;
export type BoardView = ReturnType<typeof boardViewOf>;

export interface PreviewView {
  mode: PreviewMode;
  pages: Record<PreviewMode, number>;
}

interface StudioView {
  tab: StudioTab;
  editing: boolean;
  preview: PreviewView;
}

const DEFAULT_PREVIEW: PreviewView = {
  mode: 'preview',
  pages: { preview: 0, code: 0 }
};

const DEFAULT_STUDIO_VIEW: StudioView = {
  tab: 'diagrams',
  editing: false,
  preview: DEFAULT_PREVIEW
};

function hasIncomingDiagrams(): boolean {
  try {
    const incoming = safeJSONParse<unknown>(
      sessionStorage.getItem(LATEX_HANDOFF_KEY),
      null
    );
    return Array.isArray(incoming) && incoming.length > 0;
  } catch {
    return false;
  }
}

function restoreStudioView(stored: unknown): StudioView {
  if (hasIncomingDiagrams()) return { ...DEFAULT_STUDIO_VIEW, editing: true };
  if (!isRecord(stored)) return DEFAULT_STUDIO_VIEW;
  const preview = recordOf(stored['preview']);
  const pages = recordOf(preview['pages']);
  return {
    tab: studioTab(stored['tab']),
    editing: stored['editing'] === true,
    preview: {
      mode: previewMode(preview['mode']),
      pages: {
        preview: pageIndex(pages['preview']),
        code: pageIndex(pages['code'])
      }
    }
  };
}

export function useStudioView() {
  const [view, setView] = useViewState(
    STUDIO_VIEW_KEY,
    DEFAULT_STUDIO_VIEW,
    restoreStudioView
  );
  const updateView = useCallback(
    (patch: Partial<StudioView>) =>
      setView((current) => ({ ...current, ...patch })),
    [setView]
  );
  const resetView = useCallback(() => setView(DEFAULT_STUDIO_VIEW), [setView]);
  return { view, updateView, resetView };
}
