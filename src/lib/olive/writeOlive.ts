import {
  parseCellCode,
  parseFEN,
  parseNamedCell,
  positionContext,
  validateFEN
} from 'problemist/fairy';
import {
  CONDITION_GRAMMAR,
  type KeywordGrammar,
  keywordItems,
  OPTION_GRAMMAR,
  popeyeFenOptions,
  popeyeStipulation,
  serializePopeye
} from 'problemist/popeye';

import { cellAt } from '@/lib/chess/boardUpdates';
import { invisibleCount } from '@/lib/popeye/invisible';
import { markRemark } from '@/lib/popeye/markRemark';
import type { BoardCell, ChessBoard } from '@/lib/types';
import { writeYamlDocument } from '@/lib/yaml/writeYaml';
import type { YamlMap, YamlValue } from '@/lib/yaml/yamlValue';

import { awardValue, sourceValue } from './oliveSource';
import {
  type PopeyeCommand,
  readOlive,
  STRUCTURED,
  STRUCTURED_COMMENT,
  TITLE_COMMENT
} from './readOlive';

const COLOUR_NAMES = { w: 'white', b: 'black', n: 'neutral' } as const;
const SYMBOL_REMARK = /ChessViewerSymbols .*/g;
const PIECES = new Set(['K', 'Q', 'R', 'B', 'N', 'P']);
const CONTENT = ['algebraic', 'stipulation', 'options', 'twins'] as const;
const CREDITS = ['authors', 'source', 'award', 'comments'] as const;
const OLD_SOURCE = ['date', 'source-id'] as const;
const CASTLING_ROOKS: Readonly<Record<string, readonly [number, number]>> = {
  a1: [7, 0],
  h1: [7, 7],
  a8: [0, 0],
  h8: [0, 7]
};

interface OlivePiece {
  colour: 'w' | 'b' | 'n';
  text: string;
}

function olivePiece(cell: BoardCell): OlivePiece | null {
  const named = parseNamedCell(cell);
  if (named)
    return {
      colour: named.color,
      text: [...named.attributes, named.walk].join(' ')
    };
  const code = parseCellCode(cell);
  const type = code?.type ?? cell.toUpperCase();
  if (!PIECES.has(type)) return null;
  return {
    colour: code?.color ?? (cell === cell.toUpperCase() ? 'w' : 'b'),
    text: type === 'N' ? 'S' : type
  };
}

function writeBoard(board: ChessBoard): YamlMap {
  const algebraic: YamlMap = new Map();
  for (const [row, rank] of board.entries())
    for (const [col, cell] of rank.entries()) {
      const piece = cell && olivePiece(cell);
      if (!piece) continue;
      const colour = COLOUR_NAMES[piece.colour];
      const list = (algebraic.get(colour) as YamlValue[] | undefined) ?? [];
      list.push(`${piece.text}${String.fromCharCode(97 + col)}${8 - row}`);
      algebraic.set(colour, list);
    }
  return algebraic;
}

const symbolRemarks = (board: ChessBoard): string[] =>
  serializePopeye(board).match(SYMBOL_REMARK) ?? [];

function castlingApplies(board: ChessBoard, square: string): boolean {
  const corner = CASTLING_ROOKS[square];
  if (!corner) return false;
  const [row, col] = corner;
  const [king, rook] = row === 7 ? ['K', 'R'] : ['k', 'r'];
  return cellAt(board, row, 4) === king && cellAt(board, row, col) === rook;
}

function fenOptions(fen: string, board: ChessBoard): string[] {
  return popeyeFenOptions(fen).flatMap(({ value }) => {
    const [name = '', squares = ''] = value.split(' ');
    if (name !== 'NoCastling') return [value];
    const kept = (squares.match(/../g) ?? []).filter((square) =>
      castlingApplies(board, square)
    );
    return kept.length > 0 ? [`${name} ${kept.join('')}`] : [];
  });
}

const twinId = (index: number) =>
  index < 26 ? String.fromCharCode(97 + index) : `z${index - 25}`;

function writeTwins(commands: readonly PopeyeCommand[]): YamlMap {
  const twins = commands.filter(
    ({ keyword }) => keyword === 'twin' || keyword === 'zeroposition'
  );
  const offset = twins[0]?.keyword === 'zeroposition' ? 0 : 1;
  return new Map(
    twins.map(({ value }, index) => [
      twinId(index + offset),
      value.replace(/^[a-z]{1,2}\)\s*/i, '')
    ])
  );
}

function entryOf(fen: string, marks: string): YamlMap {
  const board = parseFEN(fen);
  const commands = positionContext(fen).commands ?? [];
  const values = (keyword: string) =>
    commands
      .filter((command) => command.keyword === keyword && command.value)
      .map(({ value }) => value);
  const rules = (keyword: string, grammar: KeywordGrammar) =>
    keywordItems(values(keyword).join('\n'), grammar).map(({ text }) => text);
  const stipulation = popeyeStipulation(commands);
  const hidden =
    stipulation?.keyword === 'sstipulation' &&
    !STRUCTURED.test(stipulation.value);
  const remarks = values('remark');
  const origin = values('origin').join(', ');
  const award = values('award').join(', ');
  const fields: ReadonlyArray<readonly [string, YamlValue]> = [
    ['authors', values('author')],
    ['source', origin ? sourceValue(origin) : null],
    ['award', award ? awardValue(award) : null],
    ['algebraic', writeBoard(board)],
    ['stipulation', stipulation?.value ?? null],
    [
      'options',
      [
        ...rules('option', OPTION_GRAMMAR),
        ...rules('condition', CONDITION_GRAMMAR),
        ...remarks.filter(invisibleCount),
        ...fenOptions(fen, board)
      ]
    ],
    ['twins', writeTwins(commands)],
    [
      'comments',
      [
        ...values('title').map((title) => `${TITLE_COMMENT}${title}`),
        ...remarks.filter((remark) => !invisibleCount(remark)),
        ...(hidden ? [STRUCTURED_COMMENT] : []),
        ...symbolRemarks(board),
        ...(marks ? [markRemark(marks)] : [])
      ]
    ]
  ];
  return new Map(
    fields.filter(([key, value]) => key === 'algebraic' || !isEmpty(value))
  );
}

const isEmpty = (value: YamlValue) =>
  value === null ||
  (Array.isArray(value) && value.length === 0) ||
  (value instanceof Map && value.size === 0);

const fieldText = (entry: YamlMap, keys: readonly string[]) =>
  writeYamlDocument(new Map(keys.map((key) => [key, entry.get(key) ?? null])));

function keepOriginal(entry: YamlMap, original: YamlMap, base: YamlMap) {
  const merged: YamlMap = new Map(original);
  for (const key of CREDITS) {
    if (fieldText(entry, [key]) === fieldText(base, [key])) continue;
    const value = entry.get(key);
    if (key === 'source') for (const old of OLD_SOURCE) merged.delete(old);
    if (key === 'award') merged.delete('distinction');
    if (value === undefined) merged.delete(key);
    else merged.set(key, value);
  }
  return merged;
}

export function writeOlive(
  fen: string,
  marks = '',
  original: string | null = null
): string {
  const entry = entryOf(fen, marks);
  const [opened] = original ? readOlive(original) : [];
  if (opened?.entry && validateFEN(opened.source)) {
    const base = entryOf(opened.source, opened.marks);
    if (fieldText(base, CONTENT) === fieldText(entry, CONTENT))
      return writeYamlDocument(keepOriginal(entry, opened.entry, base));
  }
  return writeYamlDocument(entry);
}
