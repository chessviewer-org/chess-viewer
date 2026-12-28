import type { AnalysisStatus } from '@/lib/engines/core/types';

export interface SessionState {
  status: AnalysisStatus;
  message: string;
}

export class EngineSession<State extends SessionState> {
  private readonly positions = new Map<string, State>();
  private key = '';
  private receiving = false;

  constructor(
    private readonly empty: State,
    private readonly retain: (previous: State, incoming: State) => State
  ) {}

  get state(): State {
    return this.positions.get(this.key) ?? this.empty;
  }
  get complete(): boolean {
    return this.state.status === 'complete';
  }
  get selected(): string {
    return this.key;
  }

  hydrate(saved: ReadonlyMap<string, State>): void {
    for (const [key, state] of saved)
      if (!this.positions.has(key)) this.positions.set(key, state);
  }

  select(key: string): State {
    this.suspend();
    this.key = key;
    return this.state;
  }

  invalidate(): void {
    this.positions.delete(this.key);
  }

  begin(): State {
    this.receiving = true;
    const next = { ...this.state, status: 'loading' as const, message: '' };
    this.positions.set(this.key, next);
    return next;
  }

  receive(incoming: State): State | null {
    if (!this.receiving) return null;
    const next = this.retain(this.state, incoming);
    this.positions.set(this.key, next);
    if (incoming.status !== 'loading' && incoming.status !== 'running')
      this.receiving = false;
    return next;
  }

  fail(message: string): State {
    const next = { ...this.empty, status: 'error' as const, message };
    this.positions.set(this.key, next);
    this.receiving = false;
    return next;
  }

  suspend(): State {
    this.receiving = false;
    const current = this.state;
    if (current.status !== 'loading' && current.status !== 'running')
      return current;
    const next = { ...current, status: 'stopped' as const };
    this.positions.set(this.key, next);
    return next;
  }
}

export interface EngineAdapter<Request> {
  start: (request: Request) => void;
  pause: () => void;
  destroy: () => void;
  release?: () => void;
  prepare?: () => void;
}
