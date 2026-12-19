import type { SolutionLine } from '@/lib/engines/core/types';

import type { AnalysisState } from './analysisState';
import type { SearchInput } from './input';
import {
  type LineSteps,
  scoreText,
  type SearchInfo,
  searchLine
} from './output';
import type { AnalysisSettings } from './settings';

export interface Search {
  input: SearchInput;
  settings: AnalysisSettings;
  fullmove: number;
  lines: Map<number, SolutionLine>;
  unread: Map<number, SearchInfo>;
  steps: LineSteps;
}

export function newSearch(
  input: SearchInput,
  settings: AnalysisSettings
): Search {
  return {
    input,
    settings,
    fullmove: Number(input.fen.split(' ')[5]) || 1,
    lines: new Map(),
    unread: new Map(),
    steps: new Map()
  };
}

export function recordInfo(search: Search, info: SearchInfo): void {
  search.unread.delete(info.multipv);
  search.unread.set(info.multipv, info);
}

export function applyUnread(
  state: AnalysisState,
  search: Search
): AnalysisState {
  if (search.unread.size === 0) return state;
  let next = state;
  for (const info of search.unread.values()) {
    search.lines.set(
      info.multipv,
      searchLine(search.input.position, search.fullmove, info, search.steps)
    );
    next = {
      ...next,
      depth: info.depth,
      nodes: info.nodes ?? next.nodes,
      ...(info.multipv === 1 && {
        score: scoreText(info, search.input.position.turn)
      })
    };
  }
  search.unread.clear();
  return {
    ...next,
    lines: [...search.lines.values()].sort((a, b) => a.id - b.id)
  };
}
