import {
  deleteObjectDatabase,
  hasObjectStorage,
  withObjectStore
} from '@/lib/platform/objectStore';
import {
  keepStorageOnDevice,
  reportStorageFailure
} from '@/lib/platform/storageHealth';

export const WORKSPACE_DATABASE = 'chessviewer-workspace';
const STORE = 'values';

interface WorkspaceRow {
  id: string;
  value: string;
}

export function mirrorWorkspaceValue(key: string, value: string): void {
  if (!hasObjectStorage()) return;
  keepStorageOnDevice();
  withObjectStore(WORKSPACE_DATABASE, STORE, 'readwrite', (store) =>
    store.put({ id: key, value } satisfies WorkspaceRow)
  ).catch((error: unknown) =>
    reportStorageFailure(`Could not keep ${key} on this device`, error)
  );
}

export async function readWorkspaceValue(key: string): Promise<string | null> {
  if (!hasObjectStorage()) return null;
  const row: unknown = await withObjectStore(
    WORKSPACE_DATABASE,
    STORE,
    'readonly',
    (store) => store.get(key)
  );
  const value = (row as Partial<WorkspaceRow> | undefined)?.value;
  return typeof value === 'string' ? value : null;
}

export async function forgetWorkspaceValues(
  keys: readonly string[]
): Promise<void> {
  const [first, ...others] = keys;
  if (!hasObjectStorage() || first === undefined) return;
  await withObjectStore(WORKSPACE_DATABASE, STORE, 'readwrite', (store) => {
    let request: IDBRequest<undefined> = store.delete(first);
    for (const key of others) request = store.delete(key);
    return request;
  });
}

export function forgetWorkspace(): Promise<void> {
  return hasObjectStorage()
    ? deleteObjectDatabase(WORKSPACE_DATABASE)
    : Promise.resolve();
}
