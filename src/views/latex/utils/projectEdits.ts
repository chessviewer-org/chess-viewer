import { LATEX_MAX_POSITIONS } from '@chessviewer-org/chess-viewer';

import { createPosition } from '@/modules/latex/project/positions';
import type {
  LatexProject,
  StudioPosition,
  StudioSettings
} from '@/modules/latex/project/projectModel';

export type SharedFields = Partial<
  Pick<
    StudioPosition,
    'author' | 'source' | 'award' | 'stipulation' | 'remark' | 'event' | 'date'
  >
>;

const differs = <T extends object>(patch: Partial<T>, target: T) =>
  (Object.keys(patch) as (keyof T)[]).some((key) => patch[key] !== target[key]);

export function selectPosition(
  project: LatexProject,
  id: string
): LatexProject {
  return project.selectedId !== id && project.positions.some((p) => p.id === id)
    ? { ...project, selectedId: id }
    : project;
}

export function patchPosition(
  project: LatexProject,
  id: string,
  patch: Partial<StudioPosition>
): LatexProject {
  const index = project.positions.findIndex((p) => p.id === id);
  const position = project.positions[index];
  const { id: _ignored, ...changes } = patch;
  if (!position || !differs(changes, position)) return project;
  const positions = [...project.positions];
  positions[index] = { ...position, ...patch, id: position.id };
  return { ...project, positions };
}

export function patchSettings(
  project: LatexProject,
  patch: Partial<StudioSettings>
): LatexProject {
  return differs(patch, project.settings)
    ? { ...project, settings: { ...project.settings, ...patch } }
    : project;
}

export function duplicatePosition(
  project: LatexProject,
  id: string
): LatexProject {
  const index = project.positions.findIndex((p) => p.id === id);
  const source = project.positions[index];
  if (!source || project.positions.length >= LATEX_MAX_POSITIONS)
    return project;
  const copy = createPosition(source.fen, { ...source });
  const positions = [...project.positions];
  positions.splice(index + 1, 0, copy);
  return { ...project, positions, selectedId: copy.id };
}

export function removePosition(
  project: LatexProject,
  id: string
): LatexProject {
  const index = project.positions.findIndex((p) => p.id === id);
  if (index === -1) return project;
  const positions = project.positions.filter((p) => p.id !== id);
  if (positions.length === 0) return { ...project, positions, selectedId: '' };
  const selectedId =
    project.selectedId === id
      ? positions[Math.min(index, positions.length - 1)]!.id
      : project.selectedId;
  return { ...project, positions, selectedId };
}

export function movePosition(
  project: LatexProject,
  id: string,
  direction: -1 | 1
): LatexProject {
  const index = project.positions.findIndex((p) => p.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= project.positions.length)
    return project;
  const positions = [...project.positions];
  const [item] = positions.splice(index, 1);
  positions.splice(target, 0, item!);
  return { ...project, positions };
}

export function applySharedFields(
  project: LatexProject,
  patch: SharedFields
): LatexProject {
  let changed = false;
  const positions = project.positions.map((position) => {
    if (!differs(patch, position)) return position;
    changed = true;
    return { ...position, ...patch };
  });
  return changed ? { ...project, positions } : project;
}
