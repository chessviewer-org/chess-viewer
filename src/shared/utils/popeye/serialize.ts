import type { BoardCell, ChessBoard } from '@/shared/types';
import { parseCellCode } from '@/shared/utils/boardCells';
import { isCompositionSymbol } from '@/shared/utils/compositionSymbols';
import { parseNamedCell } from '@/shared/utils/fairyCells';
import { translatePopeye } from '@/shared/utils/popeyeTranslation';

import {
  DEFAULT_FEN_METADATA,
  type PopeyeCommand,
  type PopeyeDocument
} from './document';

export type PopeyeContext = Pick<PopeyeDocument, 'commands' | 'fenMetadata'> &
  Partial<Pick<PopeyeDocument, 'language'>>;

const ORTHODOX: Record<string, string> = {
  K: 'K',
  Q: 'Q',
  R: 'R',
  B: 'B',
  N: 'S',
  P: 'P'
};

export function popeyeCell(cell: BoardCell): {
  color: 'w' | 'b' | 'n';
  walk: string;
  attributes: string[];
  symbol?: string;
} {
  const named = parseNamedCell(cell);
  if (named)
    return {
      color: named.color,
      walk: named.walk,
      attributes: named.attributes
    };
  const match = /^([wbn])([KQRBNP])(90|180|270)?$/.exec(cell);
  const type = match?.[2] ?? cell.toUpperCase();
  const color =
    (match?.[1] as 'w' | 'b' | 'n' | undefined) ??
    (cell === cell.toUpperCase() ? 'w' : 'b');
  const walk = ORTHODOX[type];
  if (!walk) throw new Error(`Cannot encode piece ${cell} in Popeye.`);
  return {
    color,
    walk,
    attributes: [],
    ...(match?.[3] ? { symbol: cell } : {})
  };
}

export function serializePopeye(
  board: ChessBoard,
  context?: PopeyeContext
): string {
  const commands = context?.commands ?? [];
  const isTwin = (command: PopeyeCommand) =>
    command.keyword === 'twin' || command.keyword === 'zeroposition';
  const lines = [
    'BeginProblem',
    ...commands
      .filter((command) => !isTwin(command))
      .map((command) => `${command.keyword} ${command.value}`.trim())
  ];
  if (context?.fenMetadata && context.fenMetadata !== DEFAULT_FEN_METADATA)
    lines.push(`Remark ChessViewerFEN ${context.fenMetadata}`);
  const symbols: string[] = [];
  const groups = new Map<string, string[]>();
  board.forEach((rank, row) =>
    rank.forEach((cell, col) => {
      if (!cell) return;
      const square = `${String.fromCharCode(97 + col)}${8 - row}`;
      const code = parseCellCode(cell);
      if (code && isCompositionSymbol(code.type) && !parseNamedCell(cell)) {
        symbols.push(`${square}=${cell}`);
        return;
      }
      const piece = popeyeCell(cell);
      if (piece.symbol) symbols.push(`${square}=${piece.symbol}`);
      const color = { w: 'White', b: 'Black', n: 'Neutral' }[piece.color];
      const key = [color, ...piece.attributes].join(' ');
      const list = groups.get(key) ?? [];
      list.push(`${piece.walk}${square}`);
      groups.set(key, list);
    })
  );
  if (symbols.length)
    lines.push(`Remark ChessViewerSymbols ${symbols.join(' ')}`);
  for (const [group, pieces] of groups)
    lines.push(`Pieces ${group} ${pieces.join(' ')}`);
  const english = [
    ...lines,
    ...commands
      .filter(isTwin)
      .map((command) => `${command.keyword} ${command.value}`.trim()),
    'EndProblem'
  ].join('\n');
  return translatePopeye(english, context?.language ?? 'en');
}
