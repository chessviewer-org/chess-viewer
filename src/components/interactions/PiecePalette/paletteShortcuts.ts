import type { FairyColor, FairyRotation } from '@/shared/constants/fairyPieces';
import type { BoardCell } from '@/shared/types';
import { parseCellCode, symbolCell } from '@/shared/utils/boardCells';
import { namedCell, parseNamedCell } from '@/shared/utils/fairyCells';
import { getPieceKey } from '@/shared/utils/pieceUtils';

export function paletteShortcut(
  key: string,
  selected: BoardCell | null,
  fairy: boolean,
  reverse = false
): BoardCell | null {
  const code = selected ? parseCellCode(getPieceKey(selected) ?? '') : null;
  const color = code?.color ?? 'w';
  const rotation = code?.rotation ?? 0;
  const types = ['K', 'Q', 'R', 'B', 'N', 'P', 'C', 'X', 'S', 'T'] as const;
  const index = '1234567890'.indexOf(key);
  if (index >= 0) {
    if (index > 5 && !fairy) return null;
    return symbolCell(color, types[index]!, rotation);
  }
  if (key.toLowerCase() === 'c') {
    const colors: FairyColor[] = fairy ? ['w', 'b', 'n'] : ['w', 'b'];
    const next =
      colors[
        (colors.indexOf(color) + (reverse ? colors.length - 1 : 1)) %
          colors.length
      ]!;
    const named = selected ? parseNamedCell(selected) : null;
    return named
      ? namedCell(next, named.walk, named.attributes)
      : symbolCell(next, code?.type ?? 'P', rotation);
  }
  if (
    key.toLowerCase() === 'r' &&
    fairy &&
    !(selected && parseNamedCell(selected))
  ) {
    return symbolCell(
      color,
      code?.type ?? 'P',
      ((rotation + (reverse ? 270 : 90)) % 360) as FairyRotation
    );
  }
  return null;
}
