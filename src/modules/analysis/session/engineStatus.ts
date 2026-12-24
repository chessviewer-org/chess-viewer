interface EngineState {
  status: string;
  download: number;
  depth?: number | undefined;
  message?: string | undefined;
  elapsedMs: number;
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function engineStatus(
  state: EngineState,
  elapsedMs: number,
  enabled: boolean
): string {
  const depth = state.depth ? `Depth ${state.depth}` : '';
  switch (state.status) {
    case 'loading':
      return state.download > 0 && state.download < 1
        ? `Downloading engine · ${Math.round(state.download * 100)}%`
        : 'Loading…';
    case 'running':
      return `${depth || 'Searching'} · ${seconds(elapsedMs)}`;
    case 'complete':
      return state.message
        ? 'Game over'
        : `${depth} · ${seconds(state.elapsedMs)}`;
    case 'error':
      return 'Check position';
    default:
      return enabled ? 'Ready' : 'Paused';
  }
}

export interface SolutionCounts {
  solutions: number;
  tries: number;
  setPlay: number;
}

function countLabel({ solutions, tries, setPlay }: SolutionCounts): string {
  const parts = [`${solutions} solution${solutions === 1 ? '' : 's'}`];
  if (tries > 0) parts.push(`${tries} ${tries === 1 ? 'try' : 'tries'}`);
  if (setPlay > 0) parts.push(`${setPlay} set play`);
  return parts.join(' · ');
}

export function popeyeStatus(
  state: { status: string; elapsedMs: number },
  counts: SolutionCounts,
  elapsedMs: number,
  enabled: boolean
): string {
  switch (state.status) {
    case 'loading':
      return 'Loading…';
    case 'running':
      return `Searching · ${seconds(elapsedMs)}`;
    case 'complete':
      return `${countLabel(counts)} · ${seconds(state.elapsedMs)}`;
    case 'error':
      return 'Check problem';
    case 'timeout':
      return 'Time limit reached';
    default:
      return enabled ? 'Ready' : 'Paused';
  }
}
