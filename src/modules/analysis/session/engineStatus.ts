import { t, tCount } from '@/lib/language/translate';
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
  const depth = state.depth ? t('Depth {depth}', { depth: state.depth }) : '';
  switch (state.status) {
    case 'loading':
      return state.download > 0 && state.download < 1
        ? t('Downloading engine · {percent}%', {
            percent: Math.round(state.download * 100)
          })
        : t('Loading…');
    case 'running':
      return `${depth || t('Searching')} · ${seconds(elapsedMs)}`;
    case 'complete':
      return state.message
        ? t('Game over')
        : `${depth} · ${seconds(state.elapsedMs)}`;
    case 'error':
      return t('Check position');
    default:
      return enabled ? t('Ready') : t('Paused');
  }
}

export interface SolutionCounts {
  solutions: number;
  tries: number;
  setPlay: number;
  replies?: number | undefined;
}

function countLabel({
  solutions,
  tries,
  setPlay,
  replies
}: SolutionCounts): string {
  if (replies !== undefined)
    return tCount('{count} reply', '{count} replies', replies);
  const parts = [tCount('{count} solution', '{count} solutions', solutions)];
  if (tries > 0) parts.push(tCount('{count} try', '{count} tries', tries));
  if (setPlay > 0) parts.push(t('{count} set play', { count: setPlay }));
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
      return t('Loading…');
    case 'running':
      return t('Searching · {time}', { time: seconds(elapsedMs) });
    case 'complete':
      return `${countLabel(counts)} · ${seconds(state.elapsedMs)}`;
    case 'error':
      return t('Check problem');
    case 'timeout':
    case 'stopped':
      if (counts.solutions > 0)
        return `${countLabel(counts)} · ${seconds(state.elapsedMs)}`;
      if (state.status === 'timeout') return t('Time limit reached');
  }
  return enabled ? t('Ready') : t('Paused');
}
