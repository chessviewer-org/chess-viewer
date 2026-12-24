import { stubGlobal } from './globals';

type Key = string | number;
type Mode = 'readonly' | 'readwrite' | 'versionchange';
type Handler = (() => void) | null;

function compareKeys(a: Key, b: Key): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'number') return -1;
  if (typeof b === 'number') return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

function keyOf(value: unknown, keyPath: string): Key {
  const key = (value as Record<string, unknown>)[keyPath];
  if (typeof key !== 'string' && typeof key !== 'number')
    throw new TypeError('DataError');
  return key;
}

class StoreData {
  readonly rows = new Map<Key, unknown>();
  readonly indexes = new Map<string, string>();

  constructor(readonly keyPath: string) {}

  sortedKeys(): Key[] {
    return [...this.rows.keys()].sort(compareKeys);
  }
}

class DatabaseRecord {
  version = 0;
  readonly stores = new Map<string, StoreData>();
  readonly connections = new Set<FakeConnection>();
  writeError: Error | null = null;
  readError: Error | null = null;
}

export class FakeRequest<T> {
  result: T | undefined = undefined;
  error: Error | null = null;
  transaction: FakeTransaction | null = null;
  onsuccess: Handler = null;
  onerror: Handler = null;
  onupgradeneeded: Handler = null;
  onblocked: Handler = null;
}

class FakeObjectStore {
  constructor(
    private readonly transaction: FakeTransaction,
    private readonly data: StoreData
  ) {}

  get(key: Key) {
    return this.transaction.enqueue(
      () => structuredClone(this.data.rows.get(key)),
      false
    );
  }

  getAll() {
    return this.transaction.enqueue(
      () =>
        this.data
          .sortedKeys()
          .map((key) => structuredClone(this.data.rows.get(key))),
      false
    );
  }

  getAllKeys() {
    return this.transaction.enqueue(() => this.data.sortedKeys(), false);
  }

  createIndex(name: string, keyPath: string) {
    if (this.data.indexes.has(name)) throw new Error('ConstraintError');
    this.data.indexes.set(name, keyPath);
  }

  index(name: string) {
    const keyPath = this.data.indexes.get(name);
    if (keyPath === undefined) throw new Error('NotFoundError');
    return {
      getAll: (query: Key) =>
        this.transaction.enqueue(
          () =>
            this.data
              .sortedKeys()
              .map((key) => this.data.rows.get(key))
              .filter(
                (row) => (row as Record<string, unknown>)[keyPath] === query
              )
              .map((row) => structuredClone(row)),
          false
        )
    };
  }

  put(value: unknown) {
    return this.transaction.enqueue(() => {
      const key = keyOf(value, this.data.keyPath);
      this.data.rows.set(key, structuredClone(value));
      return key;
    }, true);
  }

  delete(key: Key) {
    return this.transaction.enqueue(() => {
      this.data.rows.delete(key);
      return undefined;
    }, true);
  }

  clear() {
    return this.transaction.enqueue(() => {
      this.data.rows.clear();
      return undefined;
    }, true);
  }
}

class FakeTransaction {
  oncomplete: Handler = null;
  onerror: Handler = null;
  onabort: Handler = null;
  error: Error | null = null;
  private readonly queue: Array<() => void> = [];
  private finished = false;

  constructor(
    private readonly record: DatabaseRecord,
    private readonly scope: string[] | null,
    readonly mode: Mode
  ) {
    queueMicrotask(() => this.pump());
  }

  objectStore(name: string): FakeObjectStore {
    const data = this.record.stores.get(name);
    if (!data || (this.scope && !this.scope.includes(name)))
      throw new Error('NotFoundError');
    return new FakeObjectStore(this, data);
  }

  enqueue<T>(run: () => T, writes: boolean): FakeRequest<T> {
    if (this.finished) throw new Error('TransactionInactiveError');
    if (writes && this.mode === 'readonly') throw new Error('ReadOnlyError');
    const request = new FakeRequest<T>();
    request.transaction = this;
    this.queue.push(() => {
      try {
        const failure = writes ? this.record.writeError : this.record.readError;
        if (failure) throw failure;
        request.result = run();
      } catch (error) {
        request.error =
          error instanceof Error ? error : new Error(String(error));
        request.onerror?.();
        throw error;
      }
      request.onsuccess?.();
    });
    return request;
  }

  private pump(): void {
    try {
      for (let task = this.queue.shift(); task; task = this.queue.shift())
        task();
    } catch (error) {
      this.finished = true;
      this.error = error instanceof Error ? error : new Error(String(error));
      this.onerror?.();
      this.onabort?.();
      return;
    }
    this.finished = true;
    this.oncomplete?.();
  }
}

class FakeConnection {
  onversionchange: Handler = null;
  onclose: Handler = null;
  closed = false;
  upgrade: FakeTransaction | null = null;

  constructor(
    private readonly record: DatabaseRecord,
    readonly name: string
  ) {}

  get version(): number {
    return this.record.version;
  }

  get objectStoreNames() {
    return { contains: (name: string) => this.record.stores.has(name) };
  }

  createObjectStore(name: string, options: { keyPath: string }) {
    if (!this.upgrade || this.record.stores.has(name))
      throw new Error('InvalidStateError');
    const data = new StoreData(options.keyPath);
    this.record.stores.set(name, data);
    return new FakeObjectStore(this.upgrade, data);
  }

  deleteObjectStore(name: string): void {
    if (!this.upgrade || !this.record.stores.delete(name))
      throw new Error('InvalidStateError');
  }

  transaction(names: string | string[], mode: Mode = 'readonly') {
    if (this.closed) throw new Error('InvalidStateError');
    const scope = Array.isArray(names) ? names : [names];
    for (const name of scope)
      if (!this.record.stores.has(name)) throw new Error('NotFoundError');
    return new FakeTransaction(this.record, scope, mode);
  }

  close(): void {
    this.closed = true;
    this.record.connections.delete(this);
  }
}

export class FakeIndexedDb {
  private readonly databases = new Map<string, DatabaseRecord>();

  open(name: string, version?: number): FakeRequest<FakeConnection> {
    const request = new FakeRequest<FakeConnection>();
    setImmediate(() => this.connect(request, name, version));
    return request;
  }

  deleteDatabase(name: string): FakeRequest<undefined> {
    const request = new FakeRequest<undefined>();
    setImmediate(() => {
      const record = this.databases.get(name);
      if (record) {
        this.releaseConnections(record);
        if (record.connections.size > 0) request.onblocked?.();
        for (const connection of record.connections) connection.closed = true;
        this.databases.delete(name);
      }
      request.onsuccess?.();
    });
    return request;
  }

  version(name: string): number {
    return this.existing(name).version;
  }

  databaseNames(): string[] {
    return [...this.databases.keys()].sort();
  }

  seed(
    name: string,
    version: number,
    stores: Record<string, { keyPath: string; rows: unknown[] }>
  ): void {
    const record = new DatabaseRecord();
    record.version = version;
    for (const [storeName, { keyPath, rows }] of Object.entries(stores)) {
      const data = new StoreData(keyPath);
      for (const row of rows)
        data.rows.set(keyOf(row, keyPath), structuredClone(row));
      record.stores.set(storeName, data);
    }
    this.databases.set(name, record);
  }

  rows(name: string, store: string): unknown[] {
    const data = this.databases.get(name)?.stores.get(store);
    if (!data) throw new Error(`${name}/${store} does not exist`);
    return data.sortedKeys().map((key) => structuredClone(data.rows.get(key)));
  }

  failWrites(name: string, error: Error | null): void {
    this.existing(name).writeError = error;
  }

  failReads(name: string, error: Error | null): void {
    this.existing(name).readError = error;
  }

  dropConnections(name: string): void {
    for (const connection of [
      ...(this.databases.get(name)?.connections ?? [])
    ]) {
      connection.close();
      connection.onclose?.();
    }
  }

  clear(): void {
    for (const record of this.databases.values())
      for (const store of record.stores.values()) store.rows.clear();
  }

  shutdown(): void {
    for (const record of this.databases.values())
      this.releaseConnections(record);
  }

  private existing(name: string): DatabaseRecord {
    const record = this.databases.get(name);
    if (!record) throw new Error(`${name} does not exist`);
    return record;
  }

  private releaseConnections(record: DatabaseRecord): void {
    for (const connection of [...record.connections])
      connection.onversionchange?.();
  }

  private connect(
    request: FakeRequest<FakeConnection>,
    name: string,
    version: number | undefined
  ): void {
    const existing = this.databases.get(name);
    const target = version ?? existing?.version ?? 1;
    if (existing && target < existing.version) {
      request.error = new Error('VersionError');
      request.onerror?.();
      return;
    }
    const record = existing ?? new DatabaseRecord();
    const upgrading = target > record.version;
    if (upgrading) {
      this.releaseConnections(record);
      if (record.connections.size > 0) {
        request.onblocked?.();
        return;
      }
    }
    const connection = new FakeConnection(record, name);
    record.connections.add(connection);
    request.result = connection;
    if (!upgrading) {
      request.onsuccess?.();
      return;
    }
    this.databases.set(name, record);
    record.version = target;
    const transaction = new FakeTransaction(record, null, 'versionchange');
    connection.upgrade = transaction;
    request.transaction = transaction;
    transaction.oncomplete = () => {
      connection.upgrade = null;
      request.onsuccess?.();
    };
    transaction.onabort = () => {
      this.databases.delete(name);
      request.error = transaction.error;
      request.onerror?.();
    };
    request.onupgradeneeded?.();
  }
}

export function installFakeIndexedDb(): FakeIndexedDb {
  const fake = new FakeIndexedDb();
  stubGlobal('indexedDB', fake);
  return fake;
}
