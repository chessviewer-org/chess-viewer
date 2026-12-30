import { MAX_POSITION_LENGTH } from 'problemist/fairy';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import { tabStore } from '@/lib/platform/browserStorage';
import { isRecord, safeJSONParse } from '@/lib/utils/json';

export const LATEX_HANDOFF_KEY = 'cv_latex_incoming';

const FIELD_LIMIT = 500;
export const LATEX_SOLUTION_LIMIT = 2000;

interface StagedPosition {
  fen: string;
  flipped: boolean;
  caption: string;
  solution: string;
}

export function stageLatexPositions(
  positions: ReadonlyArray<Partial<StagedPosition> & { fen: string }>
): boolean {
  return tabStore.set(
    LATEX_HANDOFF_KEY,
    JSON.stringify(positions.slice(0, LATEX_MAX_POSITIONS))
  );
}

function parseStaged(entry: unknown): StagedPosition[] {
  if (!isRecord(entry) || typeof entry['fen'] !== 'string') return [];
  const text = (key: string, limit: number) => {
    const value = entry[key];
    return typeof value === 'string' ? value.slice(0, limit) : '';
  };
  return [
    {
      fen: text('fen', MAX_POSITION_LENGTH),
      flipped: entry['flipped'] === true,
      caption: text('caption', FIELD_LIMIT),
      solution: text('solution', LATEX_SOLUTION_LIMIT)
    }
  ];
}

export function consumeStagedPositions(): StagedPosition[] {
  const staged = safeJSONParse<unknown>(tabStore.get(LATEX_HANDOFF_KEY), null);
  tabStore.remove(LATEX_HANDOFF_KEY);
  return Array.isArray(staged)
    ? staged.slice(0, LATEX_MAX_POSITIONS).flatMap(parseStaged)
    : [];
}
