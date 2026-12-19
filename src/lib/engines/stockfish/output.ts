import { orthodoxMoveAnimation } from '@/lib/chess/rules/animation';
import {
  parseUciMove,
  play,
  type Position,
  sanMove
} from '@/lib/chess/rules/moves';
import { positionFen } from '@/lib/chess/rules/position';
import type { SolutionLine } from '@/lib/engines/core/types';

const MAX_PLIES = 16;

export interface SearchInfo {
  multipv: number;
  depth: number;
  cp?: number;
  mate?: number;
  pv: string[];
  nodes?: number;
}

export function parseInfo(line: string): SearchInfo | null {
  if (!line.startsWith('info ') || /\b(?:lowerbound|upperbound)\b/.test(line))
    return null;
  const field = (name: string) =>
    new RegExp(`\\b${name} (-?\\d+)`).exec(line)?.[1];
  const depth = field('depth');
  const nodes = field('nodes');
  const cp = /\bscore cp (-?\d+)/.exec(line)?.[1];
  const mate = /\bscore mate (-?\d+)/.exec(line)?.[1];
  const pv = / pv ((?:[a-h][1-8][a-h][1-8][qrbn]? ?)+)/.exec(line)?.[1];
  if (!depth || !pv || (cp === undefined && mate === undefined)) return null;
  return {
    multipv: Number(field('multipv') ?? 1),
    depth: Number(depth),
    ...(nodes !== undefined && { nodes: Number(nodes) }),
    ...(cp !== undefined && { cp: Number(cp) }),
    ...(mate !== undefined && { mate: Number(mate) }),
    pv: pv.trim().split(' ')
  };
}

export function scoreText(info: SearchInfo, turn: Position['turn']): string {
  const sign = turn === 'w' ? 1 : -1;
  if (info.mate !== undefined) return `#${info.mate * sign}`;
  const pawns = ((info.cp ?? 0) * sign) / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export type LineSteps = Map<
  string,
  { position: Position; move: SolutionLine['moves'][number] }
>;

function lineStep(current: Position, uci: string) {
  const move = parseUciMove(current, uci);
  if (!move) return null;
  const position = play(current, move);
  return {
    position,
    move: {
      text: sanMove(current, move),
      board: position.board,
      fen: positionFen(position),
      animation: orthodoxMoveAnimation(current, move)
    }
  };
}

export function searchLine(
  position: Position,
  fullmove: number,
  info: SearchInfo,
  steps: LineSteps = new Map()
): SolutionLine {
  const moves: SolutionLine['moves'] = [];
  let text = '';
  let current = position;
  let number = fullmove;
  let path = '';
  for (const uci of info.pv.slice(0, MAX_PLIES)) {
    path += ` ${uci}`;
    const step = steps.get(path) ?? lineStep(current, uci);
    if (!step) break;
    steps.set(path, step);
    const prefix =
      current.turn === 'w' ? `${number}. ` : text ? '' : `${number}... `;
    text += `${text ? ' ' : ''}${prefix}${step.move.text}`;
    current = step.position;
    moves.push(step.move);
    if (current.turn === 'w') number++;
  }
  return {
    id: info.multipv,
    score: scoreText(info, position.turn),
    key: text,
    moves,
    variations: []
  };
}
