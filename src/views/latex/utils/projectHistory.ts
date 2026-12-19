import type { LatexProject } from '@/modules/latex/project/projectModel';

export const EDIT_GROUP_DELAY_MS = 750;

interface EditGroup {
  key: string;
  time: number;
}

export interface ProjectHistory {
  past: readonly LatexProject[];
  present: LatexProject;
  future: readonly LatexProject[];
  group: EditGroup | null;
}

export function createProjectHistory(project: LatexProject): ProjectHistory {
  return { past: [], present: project, future: [], group: null };
}

export function editProjectHistory(
  history: ProjectHistory,
  change: (project: LatexProject) => LatexProject,
  key: string | null = null,
  time = Date.now()
): ProjectHistory {
  const present = change(history.present);
  if (present === history.present) return history;
  const grouped =
    key !== null &&
    history.group?.key === key &&
    time >= history.group.time &&
    time - history.group.time <= EDIT_GROUP_DELAY_MS;
  return {
    past: grouped ? history.past : [...history.past, history.present],
    present,
    future: [],
    group: key === null ? null : { key, time }
  };
}

export function endProjectEdit(history: ProjectHistory): ProjectHistory {
  return history.group ? { ...history, group: null } : history;
}

export function navigateProjectHistory(
  history: ProjectHistory,
  change: (project: LatexProject) => LatexProject
): ProjectHistory {
  const present = change(history.present);
  return present === history.present
    ? history
    : { ...history, present, group: null };
}

export function undoProjectHistory(history: ProjectHistory): ProjectHistory {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    group: null
  };
}

export function redoProjectHistory(history: ProjectHistory): ProjectHistory {
  const next = history.future[0];
  if (!next) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
    group: null
  };
}
