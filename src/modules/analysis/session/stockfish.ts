import { flipTurn, mustAnswerCheck } from '@/lib/chess/rules/position';
import {
  isPreviewMove,
  isRecord,
  isText,
  restoredBase
} from '@/lib/engines/core/restore';
import {
  type AnalysisState,
  StockfishClient
} from '@/lib/engines/stockfish/client';
import type { AnalysisSettings } from '@/lib/engines/stockfish/settings';

import type { EngineAdapter } from './controller';
import { EvaluationStore } from './evaluationStore';

export interface StockfishRequest {
  fen: string;
  settings: AnalysisSettings;
  threat: boolean;
}

export function retainStockfish(
  previous: AnalysisState,
  incoming: AnalysisState
): AnalysisState {
  if (incoming.status === 'error') return incoming;
  // Keep a coherent stronger evaluation, not a mix of old and new PV ranks.
  // This mirrors CevalCtrl.preferLatestEval's rank-count and node-count preference.
  if (
    previous.lines.length > 0 &&
    (incoming.lines.length < previous.lines.length ||
      incoming.nodes < previous.nodes)
  )
    return {
      ...incoming,
      lines: previous.lines,
      score: previous.score,
      depth: previous.depth,
      nodes: previous.nodes
    };
  return incoming;
}

export function restoreStockfish(value: unknown): AnalysisState | null {
  const state = restoredBase(value);
  if (
    !state ||
    !isText(state.score, 64) ||
    !Number.isFinite(state.depth) ||
    !Number.isFinite(state.nodes) ||
    !Number.isFinite(state.download) ||
    !Array.isArray(state.lines) ||
    state.lines.length > 64 ||
    !state.lines.every(
      (line) =>
        isRecord(line) &&
        Number.isInteger(line.id) &&
        isText(line.key, 512) &&
        (line.score === undefined || isText(line.score, 64)) &&
        Array.isArray(line.moves) &&
        line.moves.every(isPreviewMove) &&
        Array.isArray(line.variations) &&
        line.variations.every(
          (variation) =>
            isRecord(variation) &&
            Number.isInteger(variation.id) &&
            isText(variation.text, 4096) &&
            Array.isArray(variation.moves) &&
            variation.moves.every(isPreviewMove)
        )
    )
  )
    return null;
  return state as unknown as AnalysisState;
}

export const stockfishEvaluations = new EvaluationStore<AnalysisState>(
  'stockfish',
  restoreStockfish,
  (state) => state.status !== 'error' && state.lines.length > 0
);

export function createStockfishAdapter(
  publish: (state: AnalysisState) => void
): EngineAdapter<StockfishRequest> {
  const client = new StockfishClient(publish);
  return {
    start: ({ fen, settings, threat }) => {
      if (threat && mustAnswerCheck(fen))
        throw new Error(
          'Threat mode is unavailable while the side to move is in check.'
        );
      client.start(threat ? flipTurn(fen) : fen, settings, threat);
    },
    pause: () => client.halt(),
    destroy: () => client.destroy()
  };
}
