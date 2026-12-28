import {
  namedCell,
  positionContext,
  serializePosition
} from 'problemist/fairy';
import { emptyBoard, popeyeOption, squareIndices } from 'problemist/popeye';

import { t } from '@/lib/language/translate';
import { invisibleCount } from '@/lib/popeye/invisible';
import { remarkMarks } from '@/lib/popeye/markRemark';
import type { ChessBoard } from '@/lib/types';
import { readYamlDocuments } from '@/lib/yaml/readYaml';
import type { YamlMap, YamlValue } from '@/lib/yaml/yamlValue';

import {
  awardText,
  listOf,
  originText,
  singleLine,
  textOf
} from './oliveSource';

export const TITLE_COMMENT = 'Title: ';
export const STRUCTURED_COMMENT = 'ChessViewerStipulation structured';
export const STRUCTURED = /^(?:white|black)\s/i;
const COLOURS = [
  ['white', 'w'],
  ['black', 'b'],
  ['neutral', 'n']
] as const;
const PIECE = /^((?:[A-Za-z]+ )*)([A-Za-z0-9]{1,2})([a-h][1-8])$/;
const NO_METADATA = positionContext('8/8/8/8/8/8/8/8 w - - 0 1');

export interface PopeyeCommand {
  keyword: string;
  value: string;
}

interface OliveEntry {
  source: string;
  entry: YamlMap;
  olive: string;
  marks: string;
  error: null;
}

export type OliveProblem =
  | OliveEntry
  | { source: ''; entry: null; olive: null; marks: ''; error: string };

function placePiece(board: ChessBoard, colour: 'w' | 'b' | 'n', text: string) {
  const match = PIECE.exec(text);
  if (!match) throw new Error(t('Invalid piece: {piece}.', { piece: text }));
  const [, attributes = '', walk = '', square = ''] = match;
  const [row, col] = squareIndices(square);
  const rank = board[row];
  if (!rank || rank[col])
    throw new Error(t('More than one piece on {square}.', { square }));
  rank[col] = namedCell(colour, walk, attributes.split(' ').filter(Boolean));
}

function readBoard(algebraic: YamlValue | undefined): ChessBoard {
  if (!(algebraic instanceof Map))
    throw new TypeError(t('This Olive entry has no diagram.'));
  const board = emptyBoard();
  for (const [name, colour] of COLOURS)
    for (const piece of listOf(algebraic.get(name)))
      placePiece(board, colour, piece);
  return board;
}

function ruleCommand(value: string): PopeyeCommand {
  if (invisibleCount(value)) return { keyword: 'remark', value };
  const [name = ''] = value.split(' ');
  return { keyword: popeyeOption(name) ? 'option' : 'condition', value };
}

const twinRank = (id: string) =>
  /^z\d+$/.test(id) ? 25 + Number(id.slice(1)) : id.charCodeAt(0) - 97;

function twinCommands(twins: YamlValue | undefined): PopeyeCommand[] {
  if (!(twins instanceof Map)) return [];
  return [...twins]
    .sort(([a], [b]) => twinRank(a) - twinRank(b))
    .map(([id, value]) => ({
      keyword: id === 'a' ? 'zeroposition' : 'twin',
      value: textOf(value)
    }));
}

const commentCommand = (comment: string): PopeyeCommand =>
  comment.startsWith(TITLE_COMMENT)
    ? { keyword: 'title', value: comment.slice(TITLE_COMMENT.length) }
    : { keyword: 'remark', value: comment };

function stipulationCommand(entry: YamlMap, comments: readonly string[]) {
  const value = textOf(entry.get('stipulation'));
  const structured =
    STRUCTURED.test(value) || comments.includes(STRUCTURED_COMMENT);
  return { keyword: structured ? 'sstipulation' : 'stipulation', value };
}

function readCommands(
  entry: YamlMap,
  comments: readonly string[]
): PopeyeCommand[] {
  const real = textOf(entry.get('non-standard-stipulation'));
  return [
    stipulationCommand(entry, comments),
    ...listOf(entry.get('options')).map(ruleCommand),
    ...listOf(entry.get('authors')).map((value) => ({
      keyword: 'author',
      value
    })),
    { keyword: 'origin', value: originText(entry) },
    { keyword: 'award', value: awardText(entry) },
    ...(real ? [{ keyword: 'remark', value: real }] : []),
    ...comments
      .filter(
        (comment) =>
          comment !== STRUCTURED_COMMENT && remarkMarks(comment) === null
      )
      .map(commentCommand),
    ...twinCommands(entry.get('twins'))
  ].filter(({ value }) => value !== '');
}

const failed = (error: string): OliveProblem => ({
  source: '',
  entry: null,
  olive: null,
  marks: '',
  error
});

function readEntry(value: YamlValue, olive: string): OliveProblem {
  try {
    if (!(value instanceof Map))
      throw new TypeError(t('This Olive entry has no diagram.'));
    const comments = listOf(value.get('comments'));
    const source = serializePosition(readBoard(value.get('algebraic')), {
      ...NO_METADATA,
      commands: readCommands(value, comments)
    });
    const marks = comments.map(remarkMarks).find(Boolean) ?? '';
    return { source, entry: value, olive, marks, error: null };
  } catch (error) {
    return failed(
      error instanceof Error ? error.message : singleLine(String(error))
    );
  }
}

export function readOlive(text: string): OliveProblem[] {
  return readYamlDocuments(text).map((document) =>
    document.error
      ? failed(
          t('Line {line} is not valid in an Olive file.', {
            line: document.error.line
          })
        )
      : readEntry(document.value, document.text)
  );
}
