import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN } from '@/lib/chess/fenParser';
import {
  legalMoves,
  play,
  type Position,
  sanMove,
  squareName
} from '@/lib/chess/rules/moves';
import { checkedPosition, isOrthodoxBoard } from '@/lib/chess/rules/position';

export interface PgnNode {
  position: Position;
  san: string;
  comments: string[];
  annotations: string[];
  children: PgnNode[];
  parent: PgnNode | null;
}
export interface PgnGame {
  headers: Map<string, string>;
  root: PgnNode;
  result: string;
}

function initialNode(headers: Map<string, string>): PgnNode {
  const variant = headers.get('Variant');
  if (variant && !/^(standard|chess|normal)$/i.test(variant))
    throw new Error('Only standard chess PGN games are supported.');
  const declared = headers.get('Result');
  if (declared && !['1-0', '0-1', '1/2-1/2', '*'].includes(declared))
    throw new Error('Invalid PGN Result header.');
  const fen = headers.get('FEN') || STARTING_FEN;
  if (headers.get('SetUp') === '1' && !headers.has('FEN'))
    throw new Error('SetUp requires a FEN header.');
  const board = parseFEN(fen);
  if (!isOrthodoxBoard(board))
    throw new Error('PGN requires a standard chess position.');
  return {
    position: checkedPosition(board, fen),
    san: '',
    comments: [],
    annotations: [],
    children: [],
    parent: null
  };
}

function advance(parent: PgnNode, token: string): PgnNode {
  const normalized = token
    .replaceAll('0', 'O')
    .replace(/[!?]+$/, '')
    .replace(/\+\+$/, '+');
  const moves = legalMoves(parent.position);
  const target = /[a-h][1-8](?=(?:=[QRBN])?[+#]?$)/.exec(normalized)?.[0];
  const candidates = moves
    .filter((move) =>
      target
        ? squareName(...move.to) === target
        : move.kind === 'castleShort' || move.kind === 'castleLong'
    )
    .map((move) => ({ move, san: sanMove(parent.position, move, moves) }))
    .filter(
      ({ san }) => san.replace(/[+#]$/, '') === normalized.replace(/[+#]$/, '')
    );
  if (candidates.length !== 1)
    throw new Error('Illegal or ambiguous PGN move: ' + token);
  const { move, san } = candidates[0]!;
  if (
    (normalized.endsWith('#') && !san.endsWith('#')) ||
    (normalized.endsWith('+') && !/[+#]$/.test(san))
  )
    throw new Error('Incorrect check indication: ' + token);
  const annotation = token.match(/[!?]+$/)?.[0];
  const node: PgnNode = {
    position: play(parent.position, move),
    san,
    comments: [],
    annotations: annotation ? [annotation] : [],
    children: [],
    parent
  };
  parent.children.push(node);
  return node;
}

export function parsePgnGames(input: string): PgnGame[] {
  if (input.length > 2_000_000)
    throw new Error('PGN input exceeds 2 million characters.');
  const text = input.replace(/^\uFEFF/, '');
  const games: PgnGame[] = [];
  let headers = new Map<string, string>();
  let root: PgnNode | null = null;
  let current: PgnNode | null = null;
  const stack: PgnNode[] = [];
  let count = 0;
  let offset = 0;
  const finish = (result = '*') => {
    if (stack.length > 0) throw new Error('Unclosed PGN variation.');
    if (!root && headers.size > 0) root = initialNode(headers);
    if (root) {
      if (root.children.length === 0 && !headers.has('FEN'))
        throw new Error('No moves or starting FEN found in the PGN.');
      const declared = headers.get('Result');
      if (declared && declared !== result && result !== '*')
        throw new Error('PGN result disagrees with the Result header.');
      games.push({
        headers,
        root,
        result: result === '*' ? declared || '*' : result
      });
    }
    headers = new Map();
    root = null;
    current = null;
  };
  while (offset < text.length) {
    const rest = text.slice(offset);
    const whitespace = /^\s+/.exec(rest);
    if (whitespace) {
      offset += whitespace[0].length;
      continue;
    }
    const char = text[offset];
    if (
      char === ';' ||
      (char === '%' && (offset === 0 || text[offset - 1] === '\n'))
    ) {
      const end = text.indexOf('\n', offset);
      offset = end === -1 ? text.length : end + 1;
      continue;
    }
    if (char === '{') {
      const end = text.indexOf('}', offset + 1);
      if (end === -1 || text.slice(offset + 1, end).includes('{'))
        throw new Error('Malformed PGN comment.');
      root ??= initialNode(headers);
      current ??= root;
      current.comments.push(text.slice(offset + 1, end).trim());
      offset = end + 1;
      continue;
    }
    if (char === '[') {
      if (root?.children.length) finish();
      const header =
        /^\[([A-Za-z][A-Za-z0-9_]*)\s+"((?:[^"\\\r\n]|\\["\\])*)"\s*\]/.exec(
          rest
        );
      if (!header) throw new Error('Malformed PGN header.');
      if (headers.has(header[1]!))
        throw new Error('Duplicate PGN header: ' + header[1]);
      headers.set(header[1]!, header[2]!.replaceAll(/\\(["\\])/g, '$1'));
      root = null;
      current = null;
      offset += header[0].length;
      continue;
    }
    root ??= initialNode(headers);
    current ??= root;
    if (char === '(') {
      if (!current.parent || stack.length >= 32)
        throw new Error('Invalid or excessively nested PGN variation.');
      stack.push(current);
      current = current.parent;
      offset++;
      continue;
    }
    if (char === ')') {
      const resume = stack.pop();
      if (!resume) throw new Error('Unexpected PGN variation closing bracket.');
      if (current === resume.parent) throw new Error('Empty PGN variation.');
      current = resume;
      offset++;
      continue;
    }
    const result = /^(1-0|0-1|1\/2-1\/2|\*)(?=$|\s|[[{}();])/.exec(rest);
    if (result) {
      if (stack.length > 0)
        throw new Error('A game result cannot end inside a variation.');
      finish(result[0]);
      offset += result[0].length;
      continue;
    }
    const number = /^\d+\.(?:\.\.)?/.exec(rest);
    if (number) {
      offset += number[0].length;
      continue;
    }
    const nag = /^\$\d+/.exec(rest);
    if (nag) {
      if (!current.parent) throw new Error('An annotation requires a move.');
      if (Number(nag[0].slice(1)) > 255)
        throw new Error('PGN annotation numbers must be between 0 and 255.');
      current.annotations.push(nag[0]);
      offset += nag[0].length;
      continue;
    }
    const token = /^[^\s{}()[\];$]+/.exec(rest)?.[0];
    if (!token)
      throw new Error('Unexpected PGN character at ' + (offset + 1) + '.');
    if (/^[!?]+$/.test(token)) {
      if (!current.parent) throw new Error('An annotation requires a move.');
      current.annotations.push(token);
    } else {
      if (++count > 10_000) throw new Error('PGN input exceeds 10,000 moves.');
      current = advance(current, token);
    }
    offset += token.length;
  }
  finish();
  if (games.length === 0) throw new Error('No PGN games found.');
  return games;
}

export function pgnContinuation(node: PgnNode): string {
  const comments = (value: PgnNode) =>
    value.comments.map((text) => '{' + text + '}').join(' ');
  const line = (first: PgnNode): string => {
    const parts: string[] = [];
    let current: PgnNode | undefined = first;
    while (current) {
      const before = current.parent!.position;
      parts.push(
        before.fullmove + (before.turn === 'w' ? '.' : '...'),
        current.san,
        ...current.annotations,
        comments(current)
      );
      if (current === current.parent!.children[0])
        current
          .parent!.children.slice(1)
          .forEach((variation) => parts.push('(' + line(variation) + ')'));
      current = current.children[0];
    }
    return parts.filter(Boolean).join(' ');
  };
  if (!node.children[0]) return '';
  return line(node.children[0]);
}
