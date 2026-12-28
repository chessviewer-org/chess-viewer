import { isFairyFEN } from 'problemist/fairy';
import { isPopeye, parsePopeye, popeyeStipulation } from 'problemist/popeye';
import { popeyeProblems } from 'problemist/popeye';

import { openOlive } from '@/lib/olive/openOlive';
import { hideInvisible } from '@/lib/popeye/invisible';
import { takeMarks } from '@/lib/popeye/markRemark';

type PositionFormat = 'fen' | 'fairy' | 'popeye';

const WIDE_POSITION_LENGTH = 90;

export const POSITION_FORMAT_LABELS: Record<PositionFormat, string> = {
  fen: 'FEN',
  fairy: 'Fairy FEN',
  popeye: 'Popeye'
};

export function positionFormat(position: string): PositionFormat | null {
  const text = position.trim();
  if (!text) return null;
  if (isPopeye(text)) return 'popeye';
  return isFairyFEN(text) ? 'fairy' : 'fen';
}

export function normalizePositionInput(value: string): string {
  return isPopeye(value) ? value : value.replaceAll(/\s*\n\s*/g, ' ');
}

const needsFullRow = (position: string): boolean =>
  positionFormat(position) === 'popeye' ||
  position.trim().length > WIDE_POSITION_LENGTH;

export function positionRowSpans(positions: readonly string[]): boolean[] {
  const wide = positions.map(() => true);
  const full = positions.map((position) => needsFullRow(position));
  for (let index = 0; index + 1 < positions.length;) {
    if (full[index] || full[index + 1]) {
      index += 1;
      continue;
    }
    wide[index] = false;
    wide[index + 1] = false;
    index += 2;
  }
  return wide;
}

export async function readImportedPositions(
  name: string,
  text: string
): Promise<string[]> {
  const olive = await openOlive(name, text);
  return olive
    ? olive.map(({ source }) => source)
    : splitImportedPositions(text);
}

export function splitImportedPositions(text: string): string[] {
  const source = text.trim();
  if (!isPopeye(source))
    return source
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  const problems = popeyeProblems(source);
  return (problems.length > 1 ? problems : [source]).map(
    (problem) => takeMarks(hideInvisible(problem)).source
  );
}

interface PopeyeSummary {
  stipulation: string | null;
  conditions: string[];
  pieces: number;
  twins: number;
  language: string;
}

export function popeyeSummary(source: string): PopeyeSummary {
  const { board, commands, language } = parsePopeye(source);
  return {
    stipulation: popeyeStipulation(commands)?.value ?? null,
    conditions: commands
      .filter(({ keyword }) => keyword === 'condition')
      .map(({ value }) => value),
    pieces: board.flat().filter(Boolean).length,
    twins: commands.filter(({ keyword }) => keyword === 'twin').length,
    language: language.toUpperCase()
  };
}
