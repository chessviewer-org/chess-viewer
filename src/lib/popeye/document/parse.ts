import { POPEYE_BEGIN } from '@/lib/popeye/popeyeLanguage';
import { popeyeLanguage, translatePopeye } from '@/lib/popeye/translation';

import {
  emptyBoard,
  parseForsyth,
  parsePieces,
  placeInitialGameArray,
  squareIndices
} from './board';
import {
  DEFAULT_FEN_METADATA,
  isPopeye,
  MAX_COMPOSITION_LENGTH,
  type PopeyeCommand,
  popeyeCommand,
  type PopeyeDocument
} from './document';

const KEYWORDS =
  'BeginProblem|EndProblem|NextProblem|Pieces|Forsyth|Condition|Stipulation|SStipulation|Option|Author|Origin|Title|Remark|Protocol|Award|LaTeXPieces|LaTeX|InitialGameArray|Twin|ZeroPosition';
const SPLIT = new RegExp(`(?=\\b(?:${KEYWORDS})\\b)`, 'i');
const LEADING = new RegExp(`^(${KEYWORDS})\\b\\s*(.*)$`, 'i');
const LINE_COMMANDS = new Set([
  'remark',
  'author',
  'title',
  'origin',
  'award',
  'protocol',
  'latex',
  'latexpieces',
  'twin'
]);
const CONTINUED_COMMANDS = new Set([
  'pieces',
  'condition',
  'option',
  'sstipulation',
  'twin',
  'latexpieces'
]);

interface Chunk {
  keyword: string | null;
  value: string;
}

function lineChunks(line: string, first: boolean): Chunk[] {
  const lead = /^(\S+)\s*(.*)$/.exec(line)!;
  const begins = popeyeLanguage(lead[1]!) === 'en' ? POPEYE_BEGIN[0] : null;
  const keyword = first ? begins : popeyeCommand(lead[1]!);
  const rest = keyword ? lead[2]! : line;
  if (keyword && LINE_COMMANDS.has(keyword)) return [{ keyword, value: rest }];
  const chunks: Chunk[] = keyword ? [{ keyword, value: '' }] : [];
  for (const part of rest.split(SPLIT).map((value) => value.trim())) {
    if (!part) continue;
    const command = LEADING.exec(part);
    if (command)
      chunks.push({
        keyword: command[1]!.toLowerCase(),
        value: command[2]!.trim()
      });
    else if (chunks.length > 0)
      chunks.at(-1)!.value = `${chunks.at(-1)!.value} ${part}`.trim();
    else chunks.push({ keyword: null, value: part });
  }
  return chunks;
}

function readCommands(source: string): PopeyeCommand[] {
  const commands: PopeyeCommand[] = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    for (const chunk of lineChunks(line, commands.length === 0)) {
      if (chunk.keyword) {
        commands.push({ keyword: chunk.keyword, value: chunk.value });
        continue;
      }
      const last = commands.at(-1);
      if (!last || !CONTINUED_COMMANDS.has(last.keyword))
        throw new Error(`Unknown Popeye line: ${chunk.value}.`);
      last.value = `${last.value} ${chunk.value}`.trim();
    }
  }
  return commands;
}

function applyRemark(doc: PopeyeDocument, value: string): boolean {
  if (/^ChessViewerFEN\s/i.test(value)) {
    doc.fenMetadata = value.slice(15).trim();
    return true;
  }
  if (!/^ChessViewerSymbols\s/i.test(value)) return false;
  for (const entry of value.slice(19).trim().split(/\s+/)) {
    const [square, symbol, extra] = entry.split('=');
    if (!square || !symbol || extra)
      throw new Error('Invalid diagram symbol override.');
    squareIndices(square);
    doc.symbols.set(square.toLowerCase(), symbol);
  }
  return true;
}

function applyCommand(doc: PopeyeDocument, { keyword, value }: PopeyeCommand) {
  if (keyword === 'pieces') return parsePieces(value, doc.board);
  if (keyword === 'forsyth') return parseForsyth(value, doc.board);
  if (keyword === 'initialgamearray') {
    if (value) throw new Error('Invalid InitialGameArray command.');
    return placeInitialGameArray(doc.board);
  }
  if (keyword === 'remark' && applyRemark(doc, value)) return;
  doc.commands.push({ keyword, value });
}

function lastWord(text: string): string {
  const trimmed = text.trimEnd();
  let start = trimmed.length;
  while (start > 0 && !/\s/.test(trimmed.charAt(start - 1))) start--;
  return trimmed.slice(start);
}

export function parsePopeye(input: string): PopeyeDocument {
  if (input.length > MAX_COMPOSITION_LENGTH)
    throw new Error('The fairy composition is too long.');
  const source = translatePopeye(input);
  const last = lastWord(source);
  if (!isPopeye(source) || popeyeCommand(last) !== 'endproblem')
    throw new Error(
      'A Popeye diagram starts with BeginProblem and ends with EndProblem.'
    );
  const doc: PopeyeDocument = {
    board: emptyBoard(),
    commands: [],
    fenMetadata: DEFAULT_FEN_METADATA,
    symbols: new Map(),
    language: popeyeLanguage(input) ?? 'en'
  };
  let ends = 0;
  let begins = 0;
  for (const command of readCommands(source)) {
    if (ends || command.keyword === 'nextproblem')
      throw new Error(
        'This input holds several problems. Use Import to choose one of them.'
      );
    if (command.keyword === 'beginproblem') {
      if (++begins !== 1) throw new Error('Load one Popeye problem at a time.');
      if (command.value) throw new Error('Invalid BeginProblem command.');
    } else if (command.keyword === 'endproblem') {
      if (command.value) throw new Error('Invalid EndProblem command.');
      ends++;
    } else applyCommand(doc, command);
  }
  if (ends !== 1) throw new Error('Load one Popeye problem at a time.');
  return doc;
}
