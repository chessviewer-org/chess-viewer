import { isPopeye, popeyeStipulation } from 'problemist/popeye';

import type { Continuation } from '@/lib/engines/popeye/continuation';

import type { AnalysisNode, AnalysisTree } from './model';
import { currentNode, movesPlayed } from './nodes';
import { analysisNodeFen } from './operations';
import { turnBefore } from './presentation';
import { awaitsReply, isColourSwapped, leadingSide, opposite } from './turns';

type Progress =
  | { state: 'open' | 'waiting' | 'finished' }
  | { state: 'continued'; continuation: Continuation };

const COUNTED = /^(.*z[a-h][1-8]|.*?[^\d.])(\d+)(\.5)?$/i;
const UNCOUNTED = /^(?:dia|pser-)/i;
const HELP = /^(?:exact-)?h/i;
const DIRECT = /^(?:#|=|==|\+|x|%|##)$/;

const OPEN: Progress = { state: 'open' };
const WAITING: Progress = { state: 'waiting' };
const FINISHED: Progress = { state: 'finished' };

const continued = (value: string, turn: 'w' | 'b'): Progress => ({
  state: 'continued',
  continuation: { keyword: 'stipulation', value, label: value, turn }
});

function seriesProgress(
  node: AnalysisNode,
  prefix: string,
  left: number
): Progress {
  const leader = leadingSide(node.position.metadata);
  if (left > 0) return continued(`${prefix}${left}`, leader);
  const goal = prefix.slice('ser-'.length);
  if (left < 0 || DIRECT.test(goal)) return FINISHED;
  return /^h(?![rs])/i.test(goal)
    ? continued(`${goal}0.5`, opposite(leader))
    : WAITING;
}

function pairedProgress(
  { position: { metadata } }: AnalysisNode,
  prefix: string,
  halves: number
): Progress {
  const isDirect = DIRECT.test(prefix);
  if (halves <= (isDirect ? 1 : 0)) return FINISHED;
  const leader = leadingSide(metadata);
  const moves = Math.floor(halves / 2);
  if (halves % 2 === 0) return continued(`${prefix}${moves}`, leader);
  if (isColourSwapped(metadata)) return WAITING;
  const turn = opposite(leader);
  if (HELP.test(prefix) && (moves > 0 || !/h[rs]/i.test(prefix)))
    return continued(`${prefix}${moves}.5`, turn);
  if (!isDirect) return WAITING;
  const side = turn === 'w' ? 'white' : 'black';
  return {
    state: 'continued',
    continuation: {
      keyword: 'sstipulation',
      value: `${side} ${halves - 1}da[${prefix}]`,
      label: `${prefix}${moves}`,
      turn
    }
  };
}

export function problemProgress(tree: AnalysisTree): Progress {
  const node = currentNode(tree);
  const moves = movesPlayed(tree);
  if (!moves[0]) return OPEN;
  const { number: first } = turnBefore(tree, moves[0][1]);
  const unchanged = awaitsReply(node) ? WAITING : OPEN;
  const { commands = [] } = node.position.metadata;
  const stipulation = isPopeye(analysisNodeFen(node))
    ? popeyeStipulation(commands)
    : undefined;
  const value = stipulation?.value.trim() ?? '#2';
  const [, prefix, whole, half] = COUNTED.exec(value) ?? [];
  if (
    stipulation?.keyword === 'sstipulation' ||
    !prefix ||
    UNCOUNTED.test(prefix)
  )
    return unchanged;
  if (/^ser-/i.test(prefix))
    return seriesProgress(node, prefix, Number(whole) - moves.length);
  const { number, slot } = turnBefore(tree, node);
  const played = 2 * (number - first) + (slot === 'first' ? 1 : 2);
  const progress = pairedProgress(
    node,
    prefix,
    2 * (Number(whole) + (half ? 1 : 0)) - played
  );
  return !stipulation && progress.state === 'finished' ? OPEN : progress;
}
