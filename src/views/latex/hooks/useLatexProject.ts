import { isFairyFEN } from 'problemist/fairy';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { logger } from '@/lib/platform/logger';
import { usableFen } from '@/modules/latex/project/fenCheck';
import {
  createDefaultProject,
  createPosition,
  parseBulkInput,
  takeStagedPositions
} from '@/modules/latex/project/positions';
import { readProject } from '@/modules/latex/project/projectLibrary';
import {
  type BuildResult,
  type LatexProject,
  type StudioPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { loadProject } from '@/modules/latex/project/projectStorage';
import { type BulkEdit, editSelected } from '@/views/latex/utils/bulkEdits';
import { buildLatex } from '@/views/latex/utils/latexBuild';
import {
  applySharedFields,
  duplicatePosition,
  movePosition,
  patchPosition,
  patchSettings,
  removePosition,
  selectPosition,
  type SharedFields
} from '@/views/latex/utils/projectEdits';
import {
  createProjectHistory,
  editProjectHistory,
  endProjectEdit,
  navigateProjectHistory,
  redoProjectHistory,
  undoProjectHistory
} from '@/views/latex/utils/projectHistory';
import { addPositions, importIncoming } from '@/views/latex/utils/projectMerge';
import { freshIncoming } from '@/views/latex/utils/projectMerge';

import { useProjectPersistence } from './useProjectPersistence';

export interface LatexProjectActions {
  select: (id: string) => void;
  editSelected: (ids: string[], operation: BulkEdit) => void;
  commitPosition: (id: string, fen: string) => void;
  updatePosition: (id: string, patch: Partial<StudioPosition>) => void;
  updateSettings: (patch: Partial<StudioSettings>) => void;
  addFen: (fen: string) => void;
  addFromText: (text: string) => number;
  addFens: (fens: string[]) => number;
  addPositions: (positions: StudioPosition[]) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  move: (id: string, direction: -1 | 1) => void;
  newProject: () => void;
  openProject: (next: LatexProject) => void;
  applyToAll: (patch: SharedFields) => void;
  undo: () => void;
  redo: () => void;
  endEdit: () => void;
}

interface LatexProjectState {
  project: LatexProject;
  build: BuildResult | null;
  invalidCount: number;
  isFull: boolean;
  canUndo: boolean;
  canRedo: boolean;
  actions: LatexProjectActions;
}

export function useLatexProject(buildEnabled: boolean): LatexProjectState {
  const [history, setHistory] = useState(() =>
    createProjectHistory(loadProject())
  );
  const [restored, setRestored] = useState(
    () => history.present.positions.length > 0
  );
  const storedProject = history.present;
  const project = useMemo<LatexProject>(
    () =>
      storedProject.settings.latexPackage !== 'diagram' &&
      storedProject.positions.some((position) => isFairyFEN(position.fen))
        ? {
            ...storedProject,
            settings: { ...storedProject.settings, latexPackage: 'diagram' }
          }
        : storedProject,
    [storedProject]
  );
  const { latest, flush } = useProjectPersistence(project);
  const edit = useCallback(
    (
      change: (current: LatexProject) => LatexProject,
      group: string | null = null
    ) => {
      const time = Date.now();
      setHistory((current) => editProjectHistory(current, change, group, time));
    },
    []
  );

  useEffect(() => {
    const original = latest.current;
    const { id, positions } = original;
    if (positions.length > 0) return;
    let cancelled = false;
    readProject(id).then(
      (found) => {
        if (cancelled) return;
        if (found?.positions.length) {
          setHistory((current) =>
            current.present === original ? createProjectHistory(found) : current
          );
        }
        setRestored(true);
      },
      (error: unknown) => {
        if (cancelled) return;
        logger.error('Could not read the LaTeX project:', error);
        // Keep the archived id untouched when storage cannot be read.
        setHistory((current) =>
          current.present === original
            ? createProjectHistory({
                ...original,
                id: createDefaultProject().id
              })
            : current
        );
        setRestored(true);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [latest]);

  useEffect(() => {
    if (!restored) return;
    const incoming = takeStagedPositions();
    if (incoming.length === 0) return;
    if (
      freshIncoming(latest.current, incoming).length >
      LATEX_MAX_POSITIONS - latest.current.positions.length
    ) {
      flush();
      setHistory(
        createProjectHistory(importIncoming(createDefaultProject(), incoming))
      );
    } else edit((current) => importIncoming(current, incoming));
  }, [edit, flush, latest, restored]);

  const invalidCount = useMemo(
    () => project.positions.filter(({ fen }) => usableFen(fen) === null).length,
    [project.positions]
  );
  const build = useMemo(
    () =>
      buildEnabled
        ? buildLatex({
            positions: project.positions,
            settings: project.settings
          })
        : null,
    [buildEnabled, project.positions, project.settings]
  );

  const actions = useMemo<LatexProjectActions>(
    () => ({
      select: (id) =>
        setHistory((current) =>
          navigateProjectHistory(current, (p) => selectPosition(p, id))
        ),
      editSelected: (ids, operation) =>
        edit((p) => editSelected(p, ids, operation)),
      commitPosition: (id, fen) => edit((p) => patchPosition(p, id, { fen })),
      updatePosition: (id, patch) => {
        const keys = Object.keys(patch).sort();
        const group = keys.every(
          (key) =>
            typeof patch[key as keyof StudioPosition] === 'string' &&
            key !== 'captionStyle' &&
            key !== 'id'
        )
          ? 'position:' + id + ':' + keys.join(',')
          : null;
        edit((p) => patchPosition(p, id, patch), group);
      },
      updateSettings: (patch) => {
        const keys = Object.keys(patch).sort();
        const group = keys.every(
          (key) => key === 'title' || key === 'documentAuthor'
        )
          ? 'settings:' + keys.join(',')
          : null;
        edit((p) => patchSettings(p, patch), group);
      },
      addFen: (fen) => edit((p) => addPositions(p, [createPosition(fen)])),
      addFromText: (text) => {
        const parsed = parseBulkInput(text);
        edit((p) => addPositions(p, parsed));
        return parsed.length;
      },
      addFens: (fens) => {
        const parsed = fens.map((fen) => createPosition(fen));
        edit((p) => importIncoming(p, parsed));
        return parsed.length;
      },
      addPositions: (positions) => edit((p) => addPositions(p, positions)),
      duplicate: (id) => edit((p) => duplicatePosition(p, id)),
      remove: (id) => edit((p) => removePosition(p, id)),
      move: (id, direction) => edit((p) => movePosition(p, id, direction)),
      newProject: () => {
        flush();
        setHistory(createProjectHistory(createDefaultProject()));
      },
      openProject: (next) => {
        flush();
        setHistory(createProjectHistory(next));
      },
      applyToAll: (patch) => edit((p) => applySharedFields(p, patch)),
      undo: () => setHistory(undoProjectHistory),
      redo: () => setHistory(redoProjectHistory),
      endEdit: () => setHistory(endProjectEdit)
    }),
    [edit, flush]
  );

  return {
    project,
    build,
    invalidCount,
    isFull: project.positions.length >= LATEX_MAX_POSITIONS,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    actions
  };
}
