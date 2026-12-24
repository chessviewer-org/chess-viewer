const KEY_PATH = 'id';

function open(database: string, store: string): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(store, { keyPath: KEY_PATH });
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error(`${database} is blocked.`));
    request.onsuccess = () => resolve(request.result);
  });
}

export function hasObjectStorage(): boolean {
  return typeof indexedDB !== 'undefined';
}

export async function withObjectStore<T>(
  database: string,
  store: string,
  mode: IDBTransactionMode,
  run: (objects: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await open(database, store);
  try {
    const transaction = db.transaction(store, mode);
    const [result] = await Promise.all([
      settle(run(transaction.objectStore(store))),
      done(transaction)
    ]);
    return result;
  } finally {
    db.close();
  }
}

export function deleteObjectDatabase(database: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(database);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}

export function settle<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function done(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
