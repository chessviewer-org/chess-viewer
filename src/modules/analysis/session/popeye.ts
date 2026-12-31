import {
  type AnalysisSettings,
  buildAnalysisInput,
  type PopeyeMove
} from 'problemist/popeye';

import {
  isPreviewMove,
  isRecord,
  isText,
  restoredBase
} from '@/lib/engines/core/restore';
import { type AnalysisState, PopeyeClient } from '@/lib/engines/popeye/client';
import {
  buildContinuationInput,
  type Continuation
} from '@/lib/engines/popeye/continuation';
import type { PreviousMove } from '@/lib/engines/popeye/moves';
import { declareInvisible, showInvisible } from '@/lib/popeye/invisible';

import type { EngineAdapter } from './controller';
import { EvaluationStore } from './evaluationStore';

interface PopeyeRequest {
  fen: string;
  stipulation: string;
  settings: AnalysisSettings;
  previousMove: PreviousMove | undefined;
  continuation?: Continuation | undefined;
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

const isPopeyeMove = (value: unknown): value is PopeyeMove =>
  isPreviewMove(value) && 'intent' in value && isRecord(value.intent);

export function restorePopeye(value: unknown): AnalysisState | null {
  const state = restoredBase(value);
  if (!state) return null;
  const { output, moves } = state;
  if (
    !isText(output) ||
    !Array.isArray(moves) ||
    moves.length > 4096 ||
    !moves.every(isPopeyeMove)
  )
    return null;
  return { ...state, output, moves };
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
    start: ({ fen, stipulation, settings, previousMove, continuation }) => {
      const source = declareInvisible(fen);
      client.start(
        showInvisible(
          continuation
            ? buildContinuationInput(source, continuation, settings)
            : buildAnalysisInput(source, stipulation, settings)
        ),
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
