import type { SolutionLine } from '@/lib/engines/core/types';

import type { AnalysisNode, AnalysisTree, MoveAnnotation } from './model';
import { analysisNodeFen } from './operations';
import { turnBefore } from './presentation';

const NAGS: Record<MoveAnnotation, string> = {
  '!': '$1',
  '?': '$2',
  '!!': '$3',
  '??': '$4',
  '!?': '$5',
  '?!': '$6'
};
const LINE_WIDTH = 80;

export interface PgnEngineResult {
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
  const { side, number } = turnBefore(tree, node);
  const tokens: string[] = [];
  if (side === 'white') tokens.push(`${number}.`);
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
  let id: number | undefined = start;
  while (id !== undefined) {
    const node: AnalysisNode = tree.nodes[id]!;
    if (node.note.kind === 'move') {
      tokens.push(...moveTokens(tree, node, needsNumber));
      needsNumber = false;
    } else {
      tokens.push(comment(`Position edit: ${node.note.description}`));
      needsNumber = true;
    }
    if (engine && id === engineAt) {
      tokens.push(engine);
      needsNumber = true;
    }
    const siblings = tree.nodes[node.parent!]!.children;
    if (siblings[0] === id && siblings.length > 1) {
      for (const sibling of siblings.slice(1))
        tokens.push('(', ...lineTokens(tree, sibling, engineAt, engine), ')');
      needsNumber = true;
    }
    id = node.children[0];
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

export function analysisPgn(
  tree: AnalysisTree,
  engine?: PgnEngineResult
): string {
  const root = tree.nodes[0]!;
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
    tag('FEN', analysisNodeFen(root)),
    ...(engine ? [tag('Annotator', engine.name)] : [])
  ];
  const tokens = [
    ...(engineText && tree.current === 0 ? [engineText] : []),
    ...(first === undefined
      ? []
      : lineTokens(tree, first, tree.current, engineText)),
    '*'
  ];
  return `${headers.join('\n')}\n\n${wrap(tokens)}\n`;
}
