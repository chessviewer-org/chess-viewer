import {
  isPopeye,
  OPTION_GRAMMAR,
  parsePopeye,
  selectedKeywords,
  solutionLines
} from 'problemist/popeye';

import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';

import type { SolutionCounts } from './engineStatus';

type LineKind = 'setPlay' | 'solution' | 'try';

const MOVE = /^(\s*)(\d+\.(?:\.\.)?)\S/;
const TWIN = /^\+?[a-z]{1,2}\)/;
const TRY = /^1\.\S+(?: \+)? \?/;
const SET_PLAY = '1...';

export const TRY_SEARCH_LIMIT = 1000;
export const SHOWN_TRIES = 50;

export function hasPopeyeOption(
  source: string,
  name: 'SetPlay' | 'Try'
): boolean {
  return (
    isPopeye(source) &&
    parsePopeye(source).commands.some(
      ({ keyword, value }) =>
        keyword === 'option' &&
        selectedKeywords(value, OPTION_GRAMMAR).has(name)
    )
  );
}

export function searchLimit(source: string, solutions: number): number {
  return hasPopeyeOption(source, 'Try') ? TRY_SEARCH_LIMIT : solutions;
}

function withSetPlayAsLines(output: string): string {
  const lines = output.replaceAll('\r', '').split('\n');
  const depths = lines.flatMap((line) => MOVE.exec(line)?.[1]!.length ?? []);
  const base = ' '.repeat(Math.min(...depths, 80));
  let beforeKeys = true;
  return lines
    .map((line) => {
      if (TWIN.test(line.trim())) beforeKeys = true;
      const number = MOVE.exec(line)?.[2];
      if (number === '1.') beforeKeys = false;
      return beforeKeys && number === SET_PLAY ? base + line.trimStart() : line;
    })
    .join('\n');
}

export function popeyeLines(
  output: string,
  moves: readonly PreviewMove[]
): SolutionLine[] {
  return solutionLines(withSetPlayAsLines(output), moves);
}

function kindOf(line: SolutionLine, hasSetPlay: boolean): LineKind {
  if (TRY.test(line.key)) return 'try';
  return hasSetPlay && line.key.startsWith(SET_PLAY) ? 'setPlay' : 'solution';
}

const ORDER: readonly LineKind[] = ['solution', 'setPlay', 'try'];

export function sortPopeyeLines(
  lines: readonly SolutionLine[],
  source: string,
  stipulation: string
): { shown: SolutionLine[]; counts: SolutionCounts } {
  const hasSetPlay =
    hasPopeyeOption(source, 'SetPlay') && !stipulation.trim().endsWith('.5');
  const counts = { solutions: 0, tries: 0, setPlay: 0 };
  const twins = new Map<string | undefined, Record<LineKind, SolutionLine[]>>();
  for (const line of lines) {
    const group = twins.get(line.twin) ?? {
      setPlay: [],
      solution: [],
      try: []
    };
    twins.set(line.twin, group);
    const kind = kindOf(line, hasSetPlay);
    if (kind === 'solution') counts.solutions++;
    else if (kind === 'setPlay') counts.setPlay++;
    else if (++counts.tries > SHOWN_TRIES) continue;
    group[kind].push(line);
  }
  return {
    shown: [...twins.values()].flatMap((group) =>
      ORDER.flatMap((kind) => group[kind])
    ),
    counts
  };
}
