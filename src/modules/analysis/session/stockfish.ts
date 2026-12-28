import { flipTurn, mustAnswerCheck } from 'problemist/rules';

import {
  isFiniteNumber,
  isSolutionLine,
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

interface StockfishRequest {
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
  if (!state) return null;
  const { score, depth, nodes, download, lines } = state;
  if (
    !isText(score, 64) ||
    !isFiniteNumber(depth) ||
    !isFiniteNumber(nodes) ||
    !isFiniteNumber(download) ||
    !Array.isArray(lines) ||
    lines.length > 64 ||
    !lines.every(isSolutionLine)
  )
    return null;
  return { ...state, score, depth, nodes, download, lines };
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
    release: () => client.destroy(),
    destroy: () => client.destroy()
  };
}
