import { LATEX_MAX_POSITIONS } from '@chessviewer-org/chess-viewer';

import { usableFen } from '@/modules/latex/project/fenCheck';
import type {
  LatexProject,
  StudioPosition
} from '@/modules/latex/project/projectModel';

export function addPositions(
  project: LatexProject,
  incoming: StudioPosition[]
): LatexProject {
  const room = LATEX_MAX_POSITIONS - project.positions.length;
  const additions = incoming.slice(0, Math.max(0, room));
  if (additions.length === 0) return project;
  return {
    ...project,
    positions: [...project.positions, ...additions],
    selectedId: additions[0]!.id
  };
}

function signature(position: StudioPosition): string {
  return `${usableFen(position.fen) ?? position.fen}|${position.flipped}`;
}

function matches(existing: StudioPosition, incoming: StudioPosition): boolean {
  return (
    signature(existing) === signature(incoming) &&
    (!incoming.solution || existing.solution === incoming.solution)
  );
}

export function freshIncoming(
  project: LatexProject,
  incoming: StudioPosition[]
): StudioPosition[] {
  return incoming.filter(
    (position) => !project.positions.some((known) => matches(known, position))
  );
}

export function importIncoming(
  project: LatexProject,
  incoming: StudioPosition[]
): LatexProject {
  if (incoming.length === 0) return project;

  const fresh = freshIncoming(project, incoming);
  if (fresh.length > 0) return addPositions(project, fresh);

  const existing = project.positions.find((p) => matches(p, incoming[0]!));
  return existing && project.selectedId !== existing.id
    ? { ...project, selectedId: existing.id }
    : project;
}
