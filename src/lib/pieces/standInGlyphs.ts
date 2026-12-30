import { FAIRY_WALKS } from 'problemist/fairy';
import {
  standInBoard as standInBoardWith,
  standInGlyphs as standInGlyphsWith
} from 'problemist/latex';

import { localStore } from '@/lib/platform/browserStorage';
import type { BoardCell } from '@/lib/types';
import { isRecord, safeJSONParse } from '@/lib/utils/json';

const STAND_IN = /^[KQRBNP](?:90|180|270)$/;
const LETTER_WALKS = new Set(
  FAIRY_WALKS.filter((walk) => !walk.glyph).map((walk) => walk.code)
);

const MEMORY_KEY = 'fairy-stand-ins';

function readMemory(): Map<string, string> {
  const stored = safeJSONParse<unknown>(localStore.get(MEMORY_KEY), null);
  if (!isRecord(stored)) return new Map();
  return new Map(
    Object.entries(stored).filter(
      (entry): entry is [string, string] =>
        LETTER_WALKS.has(entry[0]) &&
        typeof entry[1] === 'string' &&
        STAND_IN.test(entry[1])
    )
  );
}

const memory = readMemory();

export const rememberedStandIns: ReadonlyMap<string, string> = memory;

function remember(glyphs: ReadonlyMap<string, string>) {
  let changed = false;
  for (const [walk, glyph] of glyphs) {
    if (memory.get(walk) === glyph) continue;
    for (const [other, claimed] of memory)
      if (claimed === glyph) memory.delete(other);
    memory.set(walk, glyph);
    changed = true;
  }
  if (!changed) return;
  localStore.set(MEMORY_KEY, JSON.stringify(Object.fromEntries(memory)));
}

export function standInGlyphs(cells: Iterable<BoardCell>): Map<string, string> {
  const glyphs = standInGlyphsWith(cells, memory);
  remember(glyphs);
  return glyphs;
}

export function standInBoard(
  board: readonly (readonly BoardCell[])[]
): BoardCell[][] {
  return standInBoardWith(board, standInGlyphs(board.flat()));
}
