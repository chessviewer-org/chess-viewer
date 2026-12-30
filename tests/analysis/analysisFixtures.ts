import assert from 'node:assert/strict';
import { STARTING_FEN } from 'problemist';
import { parseFEN, positionContext } from 'problemist/fairy';
import {
  legalMoves,
  play,
  type Position,
  positionFromFen
} from 'problemist/rules';

import {
  hueChroma,
  lightContrast,
  luminance,
  parseColor,
  toLab
} from '@/lib/color/space';
import { type AnalysisState } from '@/lib/engines/stockfish/analysisState';
import { StockfishClient } from '@/lib/engines/stockfish/client';
import { analysisBoardMove } from '@/modules/analysis/tree/editorMoves';
import {
  appendAnalysisPosition,
  createAnalysisTree,
  selectAnalysisNode
} from '@/modules/analysis/tree/operations';

export const KIWIPETE =
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

export const ENDGAME = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1';

export const load = (fen: string): Position =>
  positionFromFen(parseFEN(fen), fen);

export const perft = (position: Position, depth: number): number =>
  depth === 0
    ? 1
    : legalMoves(position).reduce(
        (total, move) => total + perft(play(position, move), depth - 1),
        0
      );

class FakeWorker {
  sent: string[] = [];
  progressPort: MessagePort | null = null;
  terminated = false;
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage(command: string | { progressPort: MessagePort }) {
    if (typeof command !== 'string') {
      this.progressPort = command.progressPort;
      return;
    }
    this.sent.push(command);
  }
  terminate() {
    this.terminated = true;
  }
  say(text: string) {
    this.onmessage?.({ data: text } as MessageEvent<unknown>);
  }
}

export const created: StockfishClient[] = [];

export function harness(onUpdate?: (state: AnalysisState) => void) {
  const workers: FakeWorker[] = [];
  const files: string[] = [];
  const states: AnalysisState[] = [];
  const client = new StockfishClient(
    (state) => {
      states.push(state);
      onUpdate?.(state);
    },
    (file) => {
      const worker = new FakeWorker();
      workers.push(worker);
      files.push(file);
      return worker as unknown as Worker;
    }
  );
  created.push(client);
  return { client, workers, files, states };
}

export const ratio = (a: string, b: string) =>
  lightContrast(luminance(parseColor(a)!), luminance(parseColor(b)!));

export const hueOf = (color: string) =>
  hueChroma(toLab(parseColor(color)!)).hue;

export const initial = () => ({
  board: parseFEN(STARTING_FEN),
  metadata: positionContext(STARTING_FEN)
});

export const snapshot = (fen: string) => ({
  board: parseFEN(fen),
  metadata: positionContext(fen)
});

export const playEditor = (
  tree: ReturnType<typeof createAnalysisTree>,
  from: [number, number],
  to: [number, number]
) => {
  const move = analysisBoardMove(tree.nodes[tree.current]!.position, from, to);
  assert.ok(move, 'a real board move must produce a position');
  return appendAnalysisPosition(tree, move.position, move.note);
};

export function branchedGame() {
  let tree = playEditor(createAnalysisTree(initial()), [6, 4], [4, 4]);
  const e4 = tree.current;
  tree = playEditor(tree, [1, 4], [3, 4]);
  const e5 = tree.current;
  tree = playEditor(tree, [7, 6], [5, 5]);
  const nf3 = tree.current;
  tree = playEditor(selectAnalysisNode(tree, e4), [1, 2], [3, 2]);
  const c5 = tree.current;
  tree = playEditor(tree, [7, 1], [5, 2]);
  return { tree, e4, e5, nf3, c5, nc3: tree.current };
}

export function assertNavigable(tree: ReturnType<typeof createAnalysisTree>) {
  const seen = new Set<number>();
  const visit = (id: number) => {
    assert.ok(
      !seen.has(id),
      'tree must not contain cycles or duplicate parents'
    );
    seen.add(id);
    const node = tree.nodes[id]!;
    for (const child of node.children) {
      assert.equal(tree.nodes[child]!.parent, id);
      visit(child);
    }
    if (tree.preferred[id] !== undefined)
      assert.ok(node.children.includes(tree.preferred[id]));
  };
  visit(0);
  assert.equal(
    seen.size,
    Object.keys(tree.nodes).length,
    'no orphan positions may survive'
  );
  assert.ok(seen.has(tree.current), 'selected position must remain navigable');
}
