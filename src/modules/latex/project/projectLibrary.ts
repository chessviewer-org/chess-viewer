import {
  deleteObjectDatabase,
  hasObjectStorage,
  withObjectStore
} from '@/lib/platform/objectStore';

import type { LatexProject } from './projectModel';
import { sanitizeProject } from './projectStorage';

const DATABASE = 'chessviewer-latex';
const STORE = 'projects';

export interface LibraryEntry {
  id: string;
  updatedAt: number;
  project: LatexProject;
}

const withStore = <T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
) => withObjectStore(DATABASE, STORE, mode, run);

function entryOf(raw: unknown): LibraryEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { id, updatedAt, project } = raw as Record<string, unknown>;
  if (typeof id !== 'string' || typeof updatedAt !== 'number') return null;
  const sanitized = sanitizeProject(project);
  return sanitized.id === id ? { id, updatedAt, project: sanitized } : null;
}

export async function listProjects(): Promise<LibraryEntry[]> {
  const rows: unknown[] = await withStore('readonly', (store) =>
    store.getAll()
  );
  return rows
    .map(entryOf)
    .filter(
      (entry): entry is LibraryEntry =>
        entry !== null && entry.project.positions.length > 0
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function readProject(id: string): Promise<LatexProject | null> {
  const row: unknown = await withStore('readonly', (store) => store.get(id));
  return entryOf(row)?.project ?? null;
}

export async function storeProject(
  project: LatexProject,
  updatedAt = Date.now()
): Promise<void> {
  await withStore('readwrite', (store) =>
    store.put({ id: project.id, updatedAt, project })
  );
}

export async function deleteProject(id: string): Promise<void> {
  await withStore('readwrite', (store) => store.delete(id));
}

export function forgetLibrary(): Promise<void> {
  return hasObjectStorage()
    ? deleteObjectDatabase(DATABASE)
    : Promise.resolve();
}
