import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import { createPosition } from '@/modules/latex/project/positions';
import type { LatexProject } from '@/modules/latex/project/projectModel';

import type { SharedFields } from './projectEdits';

export type BulkEdit =
  | { type: 'remove' | 'duplicate' | 'flip' | 'start' | 'end' }
  | { type: 'patch'; patch: SharedFields };

export function editSelected(
  project: LatexProject,
  ids: readonly string[],
  edit: BulkEdit
): LatexProject {
  const selected = new Set(ids);
  const chosen = project.positions.filter((position) =>
    selected.has(position.id)
  );
  if (chosen.length === 0) return project;
  const rest = project.positions.filter(
    (position) => !selected.has(position.id)
  );
  if (edit.type === 'remove') {
    const index = project.positions.findIndex(
      (position) => position.id === project.selectedId
    );
    return {
      ...project,
      positions: rest,
      selectedId: selected.has(project.selectedId)
        ? rest[Math.min(index, rest.length - 1)]?.id || ''
        : project.selectedId
    };
  }
  if (edit.type === 'duplicate') {
    if (project.positions.length + chosen.length > LATEX_MAX_POSITIONS)
      return project;
    const copies = chosen.map((position) =>
      createPosition(position.fen, position)
    );
    return {
      ...project,
      positions: [...project.positions, ...copies],
      selectedId: copies[0]?.id ?? project.selectedId
    };
  }
  if (edit.type === 'start' || edit.type === 'end') {
    const positions =
      edit.type === 'start' ? [...chosen, ...rest] : [...rest, ...chosen];
    return positions.every(
      (position, index) => position === project.positions[index]
    )
      ? project
      : { ...project, positions };
  }
  let changed = false;
  const positions = project.positions.map((position) => {
    if (!selected.has(position.id)) return position;
    const patch =
      edit.type === 'patch' ? edit.patch : { flipped: !position.flipped };
    if (
      !Object.entries(patch).some(
        ([key, value]) => position[key as keyof typeof position] !== value
      )
    )
      return position;
    changed = true;
    return { ...position, ...patch };
  });
  return changed ? { ...project, positions } : project;
}
