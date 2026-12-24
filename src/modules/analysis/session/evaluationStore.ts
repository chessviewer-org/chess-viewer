import { done, settle } from '@/lib/platform/objectStore';
import { ANALYSIS_RESUME_PREFIX } from '@/lib/utils/stateFingerprint';
import { storageKeys } from '@/lib/utils/storageKeys';

import type { SessionState } from './controller';

const DATABASE = 'chessviewer-analysis';
const STORE = 'evaluations';
const MAX_ENTRIES = 80;
const RUNNING_SAVE_MS = 2000;
const INTERRUPTED =
  'The previous search was interrupted. Its result is incomplete; the engine continues from here.';

interface Entry {
  id: string;
  engine: string;
  savedAt: number;
  state: unknown;
}

let database: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(STORE, { keyPath: 'id' });
      store.createIndex('engine', 'engine');
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Analysis storage is blocked.'));
    request.onsuccess = () => {
      const forget = () => {
        database = null;
      };
      request.result.onclose = forget;
      request.result.onversionchange = () => {
        request.result.close();
        forget();
      };
      resolve(request.result);
    };
  }).catch((error: unknown) => {
    database = null;
    throw error;
  });
  return database;
}

async function readAll(engine: string): Promise<Entry[]> {
  const db = await open();
  return settle<Entry[]>(
    db.transaction(STORE).objectStore(STORE).index('engine').getAll(engine)
  );
}

async function write(engine: string, key: string, state: unknown) {
  const db = await open();
  const transaction = db.transaction(STORE, 'readwrite');
  const store = transaction.objectStore(STORE);
  store.put({ id: `${engine}:${key}`, engine, savedAt: Date.now(), state });
  const keys = store.index('engine').getAll(engine);
  keys.onsuccess = () => {
    const entries = (keys.result as Entry[]).sort(
      (a, b) => b.savedAt - a.savedAt
    );
    for (const entry of entries.slice(MAX_ENTRIES)) store.delete(entry.id);
  };
  await done(transaction);
}

export async function evaluationBytes(): Promise<number> {
  const db = await open();
  const entries = await settle<unknown[]>(
    db.transaction(STORE).objectStore(STORE).getAll()
  );
  return entries.reduce<number>(
    (sum, entry) => sum + JSON.stringify(entry).length,
    0
  );
}

export async function clearEvaluations(): Promise<void> {
  const db = await open();
  const transaction = db.transaction(STORE, 'readwrite');
  transaction.objectStore(STORE).clear();
  await done(transaction);
  clearResumeEntries();
}

function clearResumeEntries(): void {
  try {
    for (const key of storageKeys(sessionStorage))
      if (key.startsWith(ANALYSIS_RESUME_PREFIX))
        sessionStorage.removeItem(key);
  } catch {
    return;
  }
}

const live = (status: SessionState['status']) =>
  status === 'loading' || status === 'running';

export class EvaluationStore<State extends SessionState> {
  private prefetched: Map<string, State> | undefined;

  async prefetch(): Promise<void> {
    this.prefetched = await this.load();
  }

  takePrefetched(): Map<string, State> | undefined {
    const saved = this.prefetched;
    this.prefetched = undefined;
    return saved;
  }

  private readonly pending = new Map<string, State>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private latest: { key: string; state: State } | undefined;

  constructor(
    private readonly engine: string,
    private readonly restore: (value: unknown) => State | null,
    private readonly worth: (state: State) => boolean
  ) {}

  async load(): Promise<Map<string, State>> {
    const restored = new Map<string, State>();
    for (const entry of await readAll(this.engine)) {
      const state = this.restore(entry.state);
      if (state) restored.set(entry.id.slice(this.engine.length + 1), state);
    }
    const resume = this.readResume();
    if (resume) restored.set(resume.key, resume.state);
    return restored;
  }

  private get resumeKey(): string {
    return `${ANALYSIS_RESUME_PREFIX}${this.engine}`;
  }

  private readResume(): { key: string; state: State } | null {
    try {
      const saved: unknown = JSON.parse(
        sessionStorage.getItem(this.resumeKey) ?? 'null'
      );
      if (!saved || typeof saved !== 'object') return null;
      const { key, state } = saved as { key?: unknown; state?: unknown };
      const restored = this.restore(state);
      return typeof key === 'string' && restored
        ? { key, state: restored }
        : null;
    } catch {
      return null;
    }
  }

  private writeResume(): void {
    if (!this.latest) return;
    try {
      sessionStorage.setItem(this.resumeKey, JSON.stringify(this.latest));
    } catch {
      return;
    }
  }

  record(key: string, state: State): void {
    if (!this.worth(state)) return;
    if (live(state.status)) {
      const interrupted = {
        ...state,
        status: 'stopped',
        message: INTERRUPTED
      };
      this.latest = { key, state: interrupted };
      this.pending.set(key, interrupted);
      this.timer ??= setTimeout(() => this.flush(), RUNNING_SAVE_MS);
      return;
    }
    this.latest = { key, state };
    this.pending.delete(key);
    void write(this.engine, key, state).catch(() => {});
  }

  flush(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    for (const [key, state] of this.pending)
      void write(this.engine, key, state).catch(() => {});
    this.pending.clear();
    this.writeResume();
  }
}
