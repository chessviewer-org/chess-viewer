import { flipTurn } from 'problemist/rules';

import type { SolutionLine } from '@/lib/engines/core/types';

import type { AnalysisNode, AnalysisTree, MoveAnnotation } from './model';
import { branchesBeside, lineFrom, nodeAt, playedGame } from './nodes';
import { analysisNodeFen } from './operations';
import { turnBefore } from './presentation';
import { moverOf, sideToMove } from './turns';

const NAGS: Record<MoveAnnotation, string> = {
  '!': '$1',
  '?': '$2',
  '!!': '$3',
  '??': '$4',
  '!?': '$5',
  '?!': '$6'
};
const LINE_WIDTH = 80;

interface PgnEngineResult {
  name: string;
  score: string;
  lines: readonly SolutionLine[];
}

const tag = (name: string, value: string) =>
  `[${name} "${value.replaceAll(/[\\"]/g, '\\$&')}"]`;

const comment = (text: string) => `{${text.replaceAll(/[{}]/g, ' ').trim()}}`;

function engineComment({ name, score, lines }: PgnEngineResult): string {
  const rows = lines.map((line) =>
    [line.score, ...line.moves.map((move) => move.text)]
      .filter(Boolean)
      .join(' ')
  );
  return comment([score ? `${name} ${score}` : name, ...rows].join('; '));
}

function moveTokens(
  tree: AnalysisTree,
  node: AnalysisNode,
  needsNumber: boolean
): string[] {
  const { slot, number } = turnBefore(tree, node);
  const tokens: string[] = [];
  if (slot === 'first') tokens.push(`${number}.`);
  else if (needsNumber) tokens.push(`${number}...`);
  tokens.push(node.note.text);
  if (node.annotation) tokens.push(NAGS[node.annotation]);
  return tokens;
}

function lineTokens(
  tree: AnalysisTree,
  start: number,
  engineAt: number,
  engine: string | undefined
): string[] {
  const tokens: string[] = [];
  let needsNumber = true;
  for (const node of lineFrom(tree, start)) {
    tokens.push(...moveTokens(tree, node, needsNumber));
    needsNumber = false;
    if (engine && node.id === engineAt) {
      tokens.push(engine);
      needsNumber = true;
    }
    for (const branch of branchesBeside(tree, node)) {
      tokens.push('(', ...lineTokens(tree, branch, engineAt, engine), ')');
      needsNumber = true;
    }
  }
  return tokens;
}

function wrap(tokens: readonly string[]): string {
  const rows: string[] = [];
  let row = '';
  for (const word of tokens.join(' ').split(' ')) {
    if (row && row.length + word.length + 1 > LINE_WIDTH) {
      rows.push(row);
      row = word;
    } else row = row ? `${row} ${word}` : word;
  }
  if (row) rows.push(row);
  return rows.join('\n');
}

function startFen(tree: AnalysisTree, root: AnalysisNode): string {
  const fen = analysisNodeFen(root);
  const { board, metadata } = root.position;
  const [first] = root.children;
  const mover =
    first === undefined
      ? undefined
      : moverOf(board, nodeAt(tree, first).note.move);
  return !mover || mover === sideToMove(metadata) ? fen : flipTurn(fen);
}

export function analysisPgn(
  history: AnalysisTree,
  engine?: PgnEngineResult
): string {
  const { root: start, tree } = playedGame(history);
  const root = nodeAt(tree, start);
  const engineText = engine && engineComment(engine);
  const first = root.children[0];
  const headers = [
    tag('Event', 'ChessViewer analysis'),
    tag('Site', '?'),
    tag('Date', '????.??.??'),
    tag('Round', '?'),
    tag('White', '?'),
    tag('Black', '?'),
    tag('Result', '*'),
    tag('SetUp', '1'),
    tag('FEN', startFen(tree, root)),
    ...(engine ? [tag('Annotator', engine.name)] : [])
  ];
  const tokens = [
    ...(engineText && tree.current === start ? [engineText] : []),
    ...(first === undefined
      ? []
      : lineTokens(tree, first, tree.current, engineText)),
    '*'
  ];
  return `${headers.join('\n')}\n\n${wrap(tokens)}\n`;
}
