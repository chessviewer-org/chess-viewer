import {
  isPreviewMove,
  isRecord,
  isText,
  restoredBase
} from '@/lib/engines/core/restore';
import { type AnalysisState, PopeyeClient } from '@/lib/engines/popeye/client';
import { buildAnalysisInput } from '@/lib/engines/popeye/input';
import type { PreviousMove } from '@/lib/engines/popeye/moves';
import type { AnalysisSettings } from '@/lib/engines/popeye/settings';

import type { EngineAdapter } from './controller';
import { EvaluationStore } from './evaluationStore';

export interface PopeyeRequest {
  fen: string;
  stipulation: string;
  settings: AnalysisSettings;
  previousMove: PreviousMove | undefined;
}

export function retainPopeye(
  previous: AnalysisState,
  incoming: AnalysisState
): AnalysisState {
  return (incoming.status === 'loading' || incoming.status === 'running') &&
    incoming.moves.length === 0 &&
    previous.moves.length > 0
    ? { ...incoming, output: previous.output, moves: previous.moves }
    : incoming;
}

export function restorePopeye(value: unknown): AnalysisState | null {
  const state = restoredBase(value);
  if (
    !state ||
    !isText(state.output) ||
    !Array.isArray(state.moves) ||
    state.moves.length > 4096 ||
    !state.moves.every(
      (move) =>
        isPreviewMove(move) && isRecord((move as { intent?: unknown }).intent)
    )
  )
    return null;
  return state as unknown as AnalysisState;
}

export const popeyeEvaluations = new EvaluationStore<AnalysisState>(
  'popeye',
  restorePopeye,
  (state) =>
    state.status !== 'error' &&
    (state.moves.length > 0 || state.output.length > 0) &&
    state.output.length + state.moves.length * 1024 < 4 * 1024 * 1024
);

export function createPopeyeAdapter(
  publish: (state: AnalysisState) => void
): EngineAdapter<PopeyeRequest> {
  const client = new PopeyeClient(publish);
  return {
    prepare: () => client.warm(),
    start: ({ fen, stipulation, settings, previousMove }) => {
      client.start(
        buildAnalysisInput(fen, stipulation, settings),
        settings,
        previousMove
      );
      client.warm();
    },
    pause: () => client.dispose(),
    destroy: () => client.destroy()
  };
}

export function popeyeReport({
  engine,
  position,
  stipulation,
  output
}: {
  engine: string;
  position: string;
  stipulation: string;
  output: string;
}): string {
  return `${engine}\nStipulation: ${stipulation}\n\nPosition:\n${position.trim()}\n\nSolution:\n${output.trim()}\n`;
}
