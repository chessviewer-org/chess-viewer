import { parseFEN, validateFENDetailed } from 'problemist/fairy';
import {
  type AnalysisSettings,
  assertNativePieces,
  isPopeye,
  parsePopeye,
  popeyeFenOptions,
  serializePopeye
} from 'problemist/popeye';
import { checkedPosition, isOrthodoxBoard } from 'problemist/rules';

export interface Continuation {
  keyword: 'stipulation' | 'sstipulation';
  value: string;
  label: string;
  turn: 'w' | 'b';
}

const STIPULATIONS = new Set(['stipulation', 'sstipulation']);

export const listsReplies = ({ keyword }: Continuation): boolean =>
  keyword === 'sstipulation';

export function buildContinuationInput(
  fen: string,
  continuation: Continuation,
  { solutions, variations, threats }: AnalysisSettings
): string {
  if (!validateFENDetailed(fen).isValid)
    throw new Error('Enter a valid position first.');
  const board = parseFEN(fen);
  const commands = isPopeye(fen)
    ? parsePopeye(fen).commands.filter(
        ({ keyword }) => !STIPULATIONS.has(keyword)
      )
    : popeyeFenOptions(fen);
  if (
    isOrthodoxBoard(board) &&
    !commands.some(({ keyword }) => keyword === 'condition')
  )
    checkedPosition(board, `board ${continuation.turn} - - 0 1`);
  assertNativePieces(board);
  const replies = listsReplies(continuation);
  const options = [
    `NoBoard MaxSolutions ${solutions}`,
    variations || replies ? 'Variation' : '',
    threats && !replies ? '' : 'NoThreat'
  ];
  return serializePopeye(board, {
    commands: [
      ...commands,
      { keyword: continuation.keyword, value: continuation.value },
      { keyword: 'option', value: options.filter(Boolean).join(' ') }
    ],
    fenMetadata: ''
  });
}

export function replyOutput(output: string, refutes: string): string {
  return output
    .replaceAll('\r', '')
    .replaceAll(/\n\s*refutes\.(?=\n|$)/g, ` ${refutes}`)
    .replaceAll(
      /^(\s*)(\d+)\.(\.\.)?(?=\S)/gm,
      (_, indent: string, number: string, second?: string) =>
        second ? `${indent}${Number(number) + 1}.` : `${indent}${number}...`
    );
}
