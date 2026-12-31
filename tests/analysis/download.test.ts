import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseFEN, positionContext } from 'problemist/fairy';

import { popeyeReport } from '@/modules/analysis/session/popeye';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import { variationStartNode } from '@/modules/analysis/tree/navigation';
import {
  appendAnalysisPosition,
  createAnalysisTree,
  selectAnalysisNode
} from '@/modules/analysis/tree/operations';
import { analysisPgn } from '@/modules/analysis/tree/pgn';
import { draftAnchor, historyRows } from '@/modules/analysis/tree/presentation';

describe('analysis download', () => {
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  const C5 = 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  const NF3 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
  const snapshot = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });
  const play = (tree: AnalysisTree, text: string, fen: string) =>
    appendAnalysisPosition(tree, snapshot(fen), {
      kind: 'move',
      text,
      description: text,
      move: { text, board: parseFEN(fen), fen }
    });
  const header = (fen: string, annotator?: string) =>
    [
      '[Event "ChessViewer analysis"]',
      '[Site "?"]',
      '[Date "????.??.??"]',
      '[Round "?"]',
      '[White "?"]',
      '[Black "?"]',
      '[Result "*"]',
      '[SetUp "1"]',
      `[FEN "${fen}"]`,
      ...(annotator ? [`[Annotator "${annotator}"]`] : [])
    ].join('\n');
  const line = (text: string, score: string) => ({
    id: 1,
    score,
    key: text,
    moves: [{ text, board: parseFEN(E5) }],
    variations: []
  });

  test('a variation draft sits after the branches of the move it replaces', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    const e4 = tree.current;
    tree = play(tree, 'e5', E5);
    const e5 = tree.current;
    tree = play(selectAnalysisNode(tree, e4), 'c5', C5);
    const c5 = tree.current;
    tree = play(selectAnalysisNode(tree, e5), 'Nf3', NF3);
    assert.deepEqual(
      historyRows(tree, tree.nodes[0]!.children[0]!, e5).map((row) => row.kind),
      ['moves', 'branch', 'draft', 'moves']
    );
    assert.deepEqual(historyRows(tree, tree.nodes[0]!.children[0]!, c5).at(2), {
      kind: 'draft',
      move: c5
    });
    assert.equal(draftAnchor(tree, c5), e5);
    assert.equal(draftAnchor(tree, 0), undefined);
    assert.equal(draftAnchor(tree, undefined), undefined);
    assert.equal(
      historyRows(tree, tree.nodes[0]!.children[0]!).some(
        (row) => row.kind === 'draft'
      ),
      false
    );
  });

  test('a new variation starts from the position before the chosen move', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = play(tree, 'e5', E5);
    const e5 = tree.current;
    const e4 = tree.nodes[e5]!.parent!;
    assert.equal(variationStartNode(tree, e5), e4);
    tree = play(
      selectAnalysisNode(tree, variationStartNode(tree, e5)),
      'c5',
      C5
    );
    assert.deepEqual(tree.nodes[e4]!.children, [e5, tree.current]);
    assert.equal(variationStartNode(tree, 0), 0);
    assert.equal(variationStartNode(tree, 999), 999);
  });

  test('the PGN holds the moves, a nested side line and an annotation', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = play(tree, 'e5', E5);
    const e5 = tree.current;
    tree = play(selectAnalysisNode(tree, tree.nodes[e5]!.parent!), 'c5', C5);
    tree = play(selectAnalysisNode(tree, e5), 'Nf3', NF3);
    tree = {
      ...tree,
      nodes: { ...tree.nodes, [e5]: { ...tree.nodes[e5]!, annotation: '?' } }
    };
    assert.equal(
      analysisPgn(tree),
      `${header(START_FEN)}\n\n1. e4 e5 $2 ( 1... c5 ) 2. Nf3 *\n`
    );
  });

  test('a line starting with Black numbers its first move with dots', () => {
    const tree = play(createAnalysisTree(snapshot(E4)), 'e5', E5);
    assert.equal(analysisPgn(tree), `${header(E4)}\n\n1... e5 *\n`);
  });

  test('a first move by the side not on move turns the PGN position over', () => {
    const black = START_FEN.replace(' w ', ' b ');
    const tree = play(
      createAnalysisTree(snapshot(START_FEN)),
      'e5',
      'rnbqkbnr/pppp1ppp/8/4p3/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 2'
    );
    assert.equal(analysisPgn(tree), `${header(black)}\n\n1... e5 *\n`);
  });

  test('engine lines follow the current move and renumber the next one', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = play(tree, 'e5', E5);
    const e4 = tree.nodes[tree.current]!.parent!;
    const engine = {
      name: 'Stockfish 18',
      score: '+0.30',
      lines: [line('e5', '+0.30'), line('c5', '+0.40')]
    };
    assert.equal(
      analysisPgn(selectAnalysisNode(tree, e4), engine),
      `${header(START_FEN, 'Stockfish 18')}\n\n1. e4 {Stockfish 18 +0.30; +0.30 e5; +0.40 c5} 1... e5 *\n`
    );
  });

  test('engine lines at the start position come before the first move', () => {
    const tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    assert.equal(
      analysisPgn(selectAnalysisNode(tree, 0), {
        name: 'Stockfish 18',
        score: '',
        lines: []
      }),
      `${header(START_FEN, 'Stockfish 18')}\n\n{Stockfish 18} 1. e4 *\n`
    );
  });

  test('a position edit starts the PGN from the edited position', () => {
    let tree = play(createAnalysisTree(snapshot(START_FEN)), 'e4', E4);
    tree = appendAnalysisPosition(tree, snapshot(E5), {
      kind: 'edit',
      text: 'edit',
      description: 'Pawn {moved}'
    });
    tree = play(tree, 'Nf3', NF3);
    assert.equal(analysisPgn(tree), `${header(E5)}\n\n2. Nf3 *\n`);
  });

  test('tag values are escaped and no movetext line passes 80 columns', () => {
    const tree = createAnalysisTree(snapshot(START_FEN));
    const pgn = analysisPgn(tree, {
      name: 'A "quoted" \\ engine',
      score: '',
      lines: Array.from({ length: 12 }, (_, i) => line(`Move${i}`, '+1.00'))
    });
    assert.ok(pgn.includes('[Annotator "A \\"quoted\\" \\\\ engine"]'));
    const movetext = pgn.split('\n\n')[1]!.split('\n');
    assert.ok(movetext.length > 1);
    assert.ok(movetext.every((row) => row.length <= 80));
  });

  test('a line is filled to exactly 80 columns before it breaks', () => {
    const tree = createAnalysisTree(snapshot(START_FEN));
    const rows = (length: number) =>
      analysisPgn(tree, {
        name: 'E',
        score: '',
        lines: [line('x'.repeat(length), '')]
      })
        .split('\n\n')[1]!
        .trimEnd()
        .split('\n')
        .map((row) => row.length);
    assert.deepEqual(rows(73), [80]);
    assert.deepEqual(rows(74), [79, 1]);
    assert.deepEqual(rows(90), [3, 91, 1]);
  });

  test('Black is numbered again after a side line', () => {
    let tree = createAnalysisTree(snapshot(START_FEN));
    tree = play(tree, 'e4', E4);
    const e4 = tree.current;
    tree = play(selectAnalysisNode(tree, 0), 'e4', E4);
    tree = play(
      selectAnalysisNode(tree, 0),
      'Nf3',
      'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1'
    );
    tree = play(selectAnalysisNode(tree, e4), 'e5', E5);
    assert.match(
      analysisPgn(tree),
      /\n\n1\. e4 \( 1\. Nf3 \) 1\.\.\. e5 \*\n$/
    );
  });

  test('the Popeye report keeps the position, goal and engine output', () => {
    assert.equal(
      popeyeReport({
        engine: 'Popeye 4.103',
        position: ' BeginProblem\nEndProblem\n',
        stipulation: 'h#3',
        output: '\n1.Ka7 Kb1 #\n'
      }),
      'Popeye 4.103\nStipulation: h#3\n\nPosition:\nBeginProblem\nEndProblem\n\nSolution:\n1.Ka7 Kb1 #\n'
    );
  });
});
