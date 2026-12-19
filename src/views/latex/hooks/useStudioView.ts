import { isRecord, safeJSONParse } from '@chessviewer-org/chess-viewer';
import { useCallback, useLayoutEffect, useState } from 'react';

import { LATEX_HANDOFF_KEY } from '@/modules/latex/latexHandoff';

const STUDIO_VIEW_KEY = 'cv_latex_view';

type StudioTab = 'diagrams' | 'document' | 'export';
export type PreviewMode = 'preview' | 'code';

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

function pageIndex(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

function readView(): StudioView {
  try {
    const incoming = safeJSONParse<unknown>(
      sessionStorage.getItem(LATEX_HANDOFF_KEY),
      null
    );
    if (Array.isArray(incoming) && incoming.length > 0) {
      return { ...DEFAULT_STUDIO_VIEW, editing: true };
    }
    const stored = safeJSONParse<unknown>(
      sessionStorage.getItem(STUDIO_VIEW_KEY),
      null
    );
    if (!isRecord(stored)) return DEFAULT_STUDIO_VIEW;

    const tab = stored['tab'];
    const preview = stored['preview'];
    const pages = isRecord(preview) ? preview['pages'] : null;
    return {
      tab: tab === 'document' || tab === 'export' ? tab : 'diagrams',
      editing: stored['editing'] === true,
      preview: {
        mode:
          isRecord(preview) && preview['mode'] === 'code' ? 'code' : 'preview',
        pages: {
          preview: isRecord(pages) ? pageIndex(pages['preview']) : 0,
          code: isRecord(pages) ? pageIndex(pages['code']) : 0
        }
      }
    };
  } catch {
    return DEFAULT_STUDIO_VIEW;
  }
}

export function useStudioView() {
  const [view, setView] = useState(readView);
  useLayoutEffect(() => {
    try {
      if (view === DEFAULT_STUDIO_VIEW)
        sessionStorage.removeItem(STUDIO_VIEW_KEY);
      else sessionStorage.setItem(STUDIO_VIEW_KEY, JSON.stringify(view));
    } catch {
      // The studio remains usable when storage is unavailable.
    }
  }, [view]);

  const updateView = useCallback(
    (patch: Partial<StudioView>) =>
      setView((current) => ({ ...current, ...patch })),
    []
  );
  const resetView = useCallback(() => setView(DEFAULT_STUDIO_VIEW), []);
  return { view, updateView, resetView };
}
