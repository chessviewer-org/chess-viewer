import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { namedCell } from '@/lib/chess/fairyCells';
import { parseFEN, positionContext } from '@/lib/chess/fenParser';
import { positionFromFen } from '@/lib/chess/rules/moves';
import { type PreviewMove, type SolutionLine } from '@/lib/engines/core/types';
import { type PopeyeMove } from '@/lib/engines/popeye/output';
import { searchLine } from '@/lib/engines/stockfish/output';
import { solutionSequence } from '@/modules/analysis/preview/lines';
import { analysisBoardMove } from '@/modules/analysis/tree/editorMoves';
import {
  describePieceMove,
  describePiecePlacement
} from '@/modules/analysis/tree/notes';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree,
  lastAnalysisNode,
  nextAnalysisNode,
  playAnalysisLine,
  selectAnalysisNode
} from '@/modules/analysis/tree/operations';
import { moveBoardCell, setBoardCell } from '@/modules/board/boardUpdates';

import { initial, playEditor, snapshot } from './analysisFixtures';

describe('analysis tree', () => {
  test('free illegal moves record the exact squares and restore the entire previous position', () => {
    const start = initial();
    const tree = createAnalysisTree(start);
    const moved = moveBoardCell(start.board, 7, 0, 3, 4);
    const note = describePieceMove(start.board, [7, 0], [3, 4]);
    const next = appendAnalysisPosition(tree, { ...start, board: moved }, note);
    assert.equal(note.kind, 'edit');
    assert.match(note.text, /White rook a1–e5/);
    assert.match(note.description, /does not advance the turn/);
    assert.equal(tree.nodes[0]!.children.length, 0);
    assert.equal(next.nodes[next.current]!.position.board[3]![4], 'R');
    const restored = selectAnalysisNode(next, 0);
    assert.equal(
      analysisNodeFen(restored.nodes[restored.current]!),
      STARTING_FEN
    );
    assert.equal(nextAnalysisNode(restored), next.current);
  });

  test('forking from an earlier node preserves both continuations and redo follows the selected branch', () => {
    const start = initial();
    let tree = createAnalysisTree(start);
    const a = { ...start, board: moveBoardCell(start.board, 6, 4, 4, 4) };
    tree = appendAnalysisPosition(tree, a);
    const first = tree.current;
    tree = selectAnalysisNode(tree, 0);
    const b = { ...start, board: moveBoardCell(start.board, 6, 3, 4, 3) };
    tree = appendAnalysisPosition(tree, b);
    const second = tree.current;
    assert.deepEqual(tree.nodes[0]!.children, [first, second]);
    tree = selectAnalysisNode(tree, first);
    tree = selectAnalysisNode(tree, 0);
    assert.equal(nextAnalysisNode(tree), first);
    tree = selectAnalysisNode(tree, second);
    tree = selectAnalysisNode(tree, 0);
    assert.equal(lastAnalysisNode(tree), second);
  });

  test('identical continuations are reused without erasing alternatives or adding duplicate moves', () => {
    const start = initial();
    const moved = { ...start, board: moveBoardCell(start.board, 6, 4, 4, 4) };
    let tree = createAnalysisTree(start);
    assert.equal(appendAnalysisPosition(tree, initial()), tree);
    tree = appendAnalysisPosition(tree, moved);
    const id = tree.current;
    tree = selectAnalysisNode(tree, 0);
    tree = appendAnalysisPosition(tree, moved);
    assert.equal(tree.current, id);
    assert.equal(Object.keys(tree.nodes).length, 2);
    assert.equal(selectAnalysisNode(tree, 999), tree);
  });

  test('PV click plays only the requested prefix and never creates unplayed future moves', () => {
    const start = initial();
    const line = searchLine(positionFromFen(start.board, STARTING_FEN), 1, {
      multipv: 1,
      depth: 10,
      cp: 20,
      pv: ['e2e4', 'e7e5', 'g1f3']
    });
    const tree = playAnalysisLine(createAnalysisTree(start), line.moves, 0);
    assert.equal(Object.keys(tree.nodes).length, 2);
    assert.equal(tree.nodes[tree.current]!.note.text, 'e4');
    const end = tree.nodes[lastAnalysisNode(tree)]!;
    assert.equal(
      analysisNodeFen(end),
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    );
    assert.equal(nextAnalysisNode(tree), undefined);
    const extended = playAnalysisLine(
      selectAnalysisNode(tree, 0),
      line.moves,
      1
    );
    assert.equal(Object.keys(extended.nodes).length, 3);
    assert.equal(extended.nodes[extended.current]!.note.text, 'e5');
    assert.equal(nextAnalysisNode(extended), undefined);
    assert.equal(tree.nodes[tree.current]!.note.kind, 'move');
  });

  test('placements, removals and same-color replacements identify every affected piece', () => {
    const board = initial().board;
    const capture = describePieceMove(board, [7, 0], [6, 0]);
    assert.match(capture.description, /Replaced white pawn on a2/);
    const placement = describePiecePlacement(board, 7, 0, 'nQ270');
    assert.match(placement.description, /neutral queen \(270°\)/);
    assert.match(placement.description, /Replaced white rook/);
    assert.match(
      describePiecePlacement(board, 7, 0, '').description,
      /Removed white rook from a1/
    );
  });

  test('metadata-only changes and named fairy artwork survive navigation without being converted to orthodox pieces', () => {
    const start = initial();
    const fairy = namedCell('n', 'G');
    const position = {
      ...start,
      board: setBoardCell(start.board, 4, 4, fairy),
      metadata: { ...start.metadata, fenMetadata: 'b - - 3 7' }
    };
    let tree = appendAnalysisPosition(createAnalysisTree(start), position);
    const node = tree.current;
    tree = selectAnalysisNode(tree, 0);
    tree = selectAnalysisNode(tree, node);
    assert.equal(tree.nodes[node]!.position.board[4]![4], fairy);
    assert.equal(tree.nodes[node]!.position.metadata.fenMetadata, 'b - - 3 7');
    const altered = appendAnalysisPosition(tree, {
      ...position,
      metadata: { fenMetadata: 'w - - 3 7' }
    });
    assert.equal(
      altered.nodes[altered.current]!.note.text,
      'Position settings'
    );
  });

  test('nested solver variations recover their actual shared ancestors from native before/after boards', () => {
    const start = initial().board;
    const afterKey = moveBoardCell(start, 6, 4, 4, 4);
    const afterDefense = moveBoardCell(afterKey, 1, 2, 3, 2);
    const afterReply = moveBoardCell(afterDefense, 7, 6, 5, 5);
    const key: PreviewMove = {
      text: 'key',
      board: afterKey,
      animation: { before: start, motions: [] }
    };
    const defense: PreviewMove = {
      text: 'defense',
      board: afterDefense,
      animation: { before: afterKey, motions: [] }
    };
    const reply: PreviewMove = {
      text: 'reply',
      board: afterReply,
      animation: { before: afterDefense, motions: [] }
    };
    const solution: SolutionLine = {
      id: 1,
      key: 'key',
      moves: [key],
      variations: [
        { id: 2, text: 'defense', moves: [defense] },
        { id: 3, text: 'reply', moves: [reply] }
      ]
    };
    assert.deepEqual(
      solutionSequence(solution, solution.variations[1]!.moves),
      [key, defense, reply]
    );
  });

  test('fairy navigation restores native move context together with the problem conditions', () => {
    const source =
      'BeginProblem\nStipulation #2\nCondition Circe\nPieces White Kh1 Ra2\nPieces Black Kh8 Sb2\nEndProblem';
    const position = {
      board: parseFEN(source),
      metadata: positionContext(source)
    };
    const board = setBoardCell(
      moveBoardCell(position.board, 6, 0, 6, 1),
      0,
      1,
      'n'
    );
    const move: PopeyeMove = {
      text: 'Ra2*b2[+bSb8]',
      board,
      intent: { from: 48, to: 49, capture: 49, via: -1, exchange: false }
    };
    let tree = playAnalysisLine(createAnalysisTree(position), [move], 0);
    const id = tree.current;
    tree = selectAnalysisNode(tree, 0);
    tree = selectAnalysisNode(tree, id);
    const restored = tree.nodes[tree.current]!;
    assert.deepEqual((restored.note.move as PopeyeMove).intent, move.intent);
    assert.match(analysisNodeFen(restored), /condition Circe/i);
    assert.match(analysisNodeFen(restored), /stipulation #2/i);
    assert.equal(restored.position.board[0]![1], 'n');
    assert.equal(restored.position.board[6]![1], 'R');
  });

  test('rules-off workflow distinguishes legal play, backwards pawn edits and consecutive same-color moves without consuming turns', () => {
    let tree = createAnalysisTree(initial());
    tree = playEditor(tree, [6, 3], [4, 3]);
    assert.equal(tree.nodes[tree.current]!.note.text, 'd4');
    assert.equal(
      analysisNodeFen(tree.nodes[tree.current]!),
      'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1'
    );
    tree = playEditor(tree, [1, 3], [3, 3]);
    tree = playEditor(tree, [4, 3], [5, 3]);
    assert.equal(tree.nodes[tree.current]!.note.kind, 'edit');
    assert.match(
      tree.nodes[tree.current]!.note.description,
      /White pawn moved from d4 to d3/
    );
    assert.equal(
      tree.nodes[tree.current]!.position.metadata.fenMetadata,
      'w KQkq d6 0 2'
    );
    tree = playEditor(tree, [7, 1], [5, 2]);
    assert.equal(tree.nodes[tree.current]!.note.text, 'Nc3');
    tree = playEditor(tree, [6, 4], [4, 4]);
    assert.equal(tree.nodes[tree.current]!.note.kind, 'edit');
    assert.match(
      tree.nodes[tree.current]!.note.description,
      /White pawn moved from e2 to e4/
    );
    assert.equal(
      tree.nodes[tree.current]!.position.metadata.fenMetadata.split(' ')[0],
      'b'
    );
    tree = playEditor(tree, [1, 4], [3, 4]);
    assert.equal(tree.nodes[tree.current]!.note.text, 'e5');
    tree = playEditor(tree, [0, 1], [3, 2]);
    assert.equal(tree.nodes[tree.current]!.note.kind, 'edit');
    assert.match(
      tree.nodes[tree.current]!.note.description,
      /Black knight moved from b8 to c5/
    );
    assert.equal(
      tree.nodes[tree.current]!.position.metadata.fenMetadata,
      'w KQkq e6 0 3'
    );
    assert.equal(
      analysisNodeFen(tree.nodes[tree.current]!),
      'r1bqkbnr/ppp2ppp/8/2npp3/4P3/2NP4/PPP2PPP/R1BQKBNR w KQkq e6 0 3'
    );
  });

  test('rules-off legal special moves update all affected squares, rights and SAN', () => {
    for (const [before, from, to, san, after] of [
      [
        'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
        [7, 4],
        [7, 6],
        'O-O',
        'r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1'
      ],
      [
        '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2',
        [3, 4],
        [2, 3],
        'exd6',
        '4k3/8/3P4/8/8/8/8/4K3 b - - 0 2'
      ],
      [
        '7k/P7/8/8/8/8/8/7K w - - 0 1',
        [1, 0],
        [0, 0],
        'a8=Q+',
        'Q6k/8/8/8/8/8/8/7K b - - 0 1'
      ]
    ] as const) {
      const result = analysisBoardMove(snapshot(before), [...from], [...to]);
      assert.ok(result);
      assert.equal(result.note.kind, 'move');
      assert.equal(result.note.text, san);
      const tree = appendAnalysisPosition(
        createAnalysisTree(snapshot(before)),
        result.position,
        result.note
      );
      assert.equal(analysisNodeFen(tree.nodes[tree.current]!), after);
      assert.ok(result.preview.animation?.motions.length);
    }
    // Moving a pinned rook sideways is geometrically possible, but exposes its king.
    const pinned = analysisBoardMove(
      snapshot('4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1'),
      [6, 4],
      [6, 5]
    );
    assert.equal(pinned?.note.kind, 'edit');
    assert.equal(pinned?.position.metadata.fenMetadata, 'w - - 0 1');
  });
});
