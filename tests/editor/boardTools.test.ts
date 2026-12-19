import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN, positionContext } from '@/lib/chess/fenParser';
import { translatePopeye } from '@/lib/popeye/translation';
import { useInteractiveBoard } from '@/modules/board/hooks/useInteractiveBoard';
import { readSnapshotArrows } from '@/modules/editor/hooks/snapshotArrows';
import { useBoardTransforms } from '@/modules/editor/hooks/useBoardTransforms';

import { actSync, renderHook } from '@tests/support/dom';
import { fakeDocument, FakeElement } from '@tests/support/editorEnv';

import { KINGS, track } from './editorSetup';

describe('readSnapshotArrows', () => {
  const arrow = (overrides: Record<string, unknown> = {}) => ({
    from: [6, 4],
    to: [4, 4],
    rank: 0,
    tone: 'hint',
    ...overrides
  });
  const place = (
    variant: 'standard' | 'fairy',
    dataset: string | undefined,
    mode = variant
  ) => {
    const el = new FakeElement();
    if (dataset !== undefined) el.dataset['snapshotArrows'] = dataset;
    fakeDocument.selectors.set(
      `#root [data-palette-mode="${mode}"][data-snapshot-arrows]`,
      el
    );
  };

  test('returns the stored arrows when the FEN matches', () => {
    const arrows = [arrow(), arrow({ tone: 'threat', rank: 3 })];
    place('standard', JSON.stringify({ fen: KINGS, arrows }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), arrows);
  });

  test('returns nothing without an element, data or a FEN match', () => {
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    place('standard', undefined);
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    place('standard', '');
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    place('standard', JSON.stringify({ fen: STARTING_FEN, arrows: [arrow()] }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
  });

  test('only the matching variant is read', () => {
    place('fairy', JSON.stringify({ fen: KINGS, arrows: [arrow()] }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    assert.deepStrictEqual(readSnapshotArrows('fairy', KINGS), [arrow()]);
  });

  test('hostile payloads yield no arrows', () => {
    for (const payload of [
      '{broken',
      'null',
      '42',
      '"text"',
      '[]',
      JSON.stringify({ fen: KINGS }),
      JSON.stringify({ fen: KINGS, arrows: 'x' }),
      JSON.stringify({ fen: KINGS, arrows: { length: 1 } })
    ]) {
      place('standard', payload);
      assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), []);
    }
  });

  test('malformed arrows are filtered individually', () => {
    const good = arrow();
    const bad = [
      null,
      7,
      arrow({ from: [8, 0] }),
      arrow({ from: [-1, 0] }),
      arrow({ to: [0, 8] }),
      arrow({ from: [1.5, 2] }),
      arrow({ from: [1, 2, 3] }),
      arrow({ to: 'e4' }),
      arrow({ to: undefined }),
      arrow({ rank: -1 }),
      arrow({ rank: 0.5 }),
      arrow({ rank: '1' }),
      arrow({ tone: 'danger' }),
      arrow({ tone: undefined }),
      arrow({ from: ['1', '2'] })
    ];
    place(
      'standard',
      JSON.stringify({ fen: KINGS, arrows: [bad[0], good, ...bad.slice(1)] })
    );
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), [good]);
  });

  test('board edge coordinates 0 and 7 are accepted', () => {
    const edge = arrow({ from: [0, 0], to: [7, 7] });
    place('standard', JSON.stringify({ fen: KINGS, arrows: [edge] }));
    assert.deepStrictEqual(readSnapshotArrows('standard', KINGS), [edge]);
  });
});

describe('Board Tools position edits', () => {
  const metadata = 'b - - 7 12';
  const original = `8/8/8/8/8/3Q4/8/8 ${metadata}`;

  const mount = (initialFen = original) => {
    const positions: string[] = [];
    const h = track(
      renderHook(() => {
        const history = useInteractiveBoard(
          initialFen,
          (fen) => positions.push(fen),
          'standard'
        );
        const transforms = useBoardTransforms({
          editor: { board: history.board, history },
          fen: positions.at(-1) ?? initialFen,
          clearSelection: () => {}
        });
        return { history, transforms };
      })
    );
    return { h, positions };
  };

  const cases = [
    ['mirror files', (t) => t.mirror('left-right'), '8/8/8/8/8/4Q3/8/8'],
    ['mirror ranks', (t) => t.mirror('up-down'), '8/8/3Q4/8/8/8/8/8'],
    ['mirror a8–h1', (t) => t.mirror('a8-h1'), '8/8/8/5Q2/8/8/8/8'],
    ['mirror a1–h8', (t) => t.mirror('a1-h8'), '8/8/8/8/2Q5/8/8/8'],
    ['rotate left', (t) => t.rotate('left'), '8/8/8/8/5Q2/8/8/8'],
    ['rotate half turn', (t) => t.rotate('half'), '8/8/4Q3/8/8/8/8/8'],
    ['rotate right', (t) => t.rotate('right'), '8/8/8/2Q5/8/8/8/8'],
    ['shift left', (t) => t.shift('left'), '8/8/8/8/8/2Q5/8/8'],
    ['shift right', (t) => t.shift('right'), '8/8/8/8/8/4Q3/8/8'],
    ['shift up', (t) => t.shift('up'), '8/8/8/8/3Q4/8/8/8'],
    ['shift down', (t) => t.shift('down'), '8/8/8/8/8/8/3Q4/8'],
    ['shift up-left', (t) => t.shift('up-left'), '8/8/8/8/2Q5/8/8/8'],
    ['shift up-right', (t) => t.shift('up-right'), '8/8/8/8/4Q3/8/8/8'],
    ['shift down-left', (t) => t.shift('down-left'), '8/8/8/8/8/8/2Q5/8'],
    ['shift down-right', (t) => t.shift('down-right'), '8/8/8/8/8/8/4Q3/8'],
    ['swap colours', (t) => t.swap(), '8/8/8/8/8/3q4/8/8']
  ] satisfies readonly [
    string,
    (transforms: ReturnType<typeof useBoardTransforms>) => void,
    string
  ][];

  for (const [label, run, placement] of cases) {
    test(`${label} updates the position without advancing the turn and can be undone`, () => {
      const { h, positions } = mount();
      actSync(() => run(h.current.transforms));
      assert.deepStrictEqual(positions, [`${placement} ${metadata}`]);
      assert.equal(h.current.history.canUndo, true);
      actSync(() => h.current.history.undo());
      assert.equal(positions.at(-1), original);
      assert.equal(h.current.history.canRedo, true);
      actSync(() => h.current.history.redo());
      assert.equal(positions.at(-1), `${placement} ${metadata}`);
    });
  }

  test('reverse colours reflects ranks, swaps colours, changes the side to move and can be undone', () => {
    const { h, positions } = mount();
    actSync(() => h.current.transforms.reverse());
    assert.deepStrictEqual(positions, ['8/8/3q4/8/8/8/8/8 w - - 7 12']);
    actSync(() => h.current.history.undo());
    assert.equal(positions.at(-1), original);
  });

  test('reverse colours leaves a colour-symmetric position and its rights untouched', () => {
    const { h, positions } = mount(STARTING_FEN);
    actSync(() => h.current.transforms.reverse());
    assert.deepStrictEqual(positions, []);
    assert.equal(h.current.history.canUndo, false);
  });

  test('a blocked shift preserves castling rights and creates no undo entry', () => {
    const { h, positions } = mount(STARTING_FEN);
    actSync(() => h.current.transforms.shift('up'));
    assert.deepStrictEqual(positions, []);
    assert.equal(h.current.history.canUndo, false);
  });

  test('a transform that leaves the position unchanged creates no undo entry', () => {
    const { h, positions } = mount('8/8/8/8/8/8/8/8 w - - 0 1');
    actSync(() => h.current.transforms.mirror('left-right'));
    actSync(() => h.current.transforms.swap());
    assert.deepStrictEqual(positions, []);
    assert.equal(h.current.history.canUndo, false);
  });
});

describe('Board Tools fairy position edits', () => {
  const metadata = 'b - - 7 12';
  const original = `8/8/8/5-B2/2*1Q5/3*2r4/8/8 ${metadata}`;

  const mount = (initialFen = original) => {
    const positions: string[] = [];
    const state = { cleared: 0 };
    const h = track(
      renderHook(() => {
        const history = useInteractiveBoard(
          initialFen,
          (fen) => positions.push(fen),
          'fairy'
        );
        const transforms = useBoardTransforms({
          editor: { board: history.board, history },
          fen: positions.at(-1) ?? initialFen,
          clearSelection: () => {
            state.cleared++;
          }
        });
        return { history, transforms };
      })
    );
    return { h, positions, state };
  };

  const cases = [
    [
      'mirror files',
      (t) => t.mirror('left-right'),
      '8/8/8/2-B5/5*1Q2/4*2r3/8/8'
    ],
    ['mirror ranks', (t) => t.mirror('up-down'), '8/8/3*2r4/2*1Q5/5-B2/8/8/8'],
    ['mirror a8–h1', (t) => t.mirror('a8-h1'), '8/8/4*1Q3/5*2r2/8/3-B4/8/8'],
    ['mirror a1–h8', (t) => t.mirror('a1-h8'), '8/8/4-B3/8/2*2r5/3*1Q4/8/8'],
    ['rotate left', (t) => t.rotate('left'), '8/8/3-B4/8/5*2r2/4*1Q3/8/8'],
    ['rotate half turn', (t) => t.rotate('half'), '8/8/4*2r3/5*1Q2/2-B5/8/8/8'],
    ['rotate right', (t) => t.rotate('right'), '8/8/3*1Q4/2*2r5/8/4-B3/8/8'],
    ['shift left', (t) => t.shift('left'), '8/8/8/4-B3/1*1Q6/2*2r5/8/8'],
    ['shift right', (t) => t.shift('right'), '8/8/8/6-B1/3*1Q4/4*2r3/8/8'],
    ['shift up', (t) => t.shift('up'), '8/8/5-B2/2*1Q5/3*2r4/8/8/8'],
    ['shift down', (t) => t.shift('down'), '8/8/8/8/5-B2/2*1Q5/3*2r4/8'],
    ['shift up-left', (t) => t.shift('up-left'), '8/8/4-B3/1*1Q6/2*2r5/8/8/8'],
    [
      'shift up-right',
      (t) => t.shift('up-right'),
      '8/8/6-B1/3*1Q4/4*2r3/8/8/8'
    ],
    [
      'shift down-left',
      (t) => t.shift('down-left'),
      '8/8/8/8/4-B3/1*1Q6/2*2r5/8'
    ],
    [
      'shift down-right',
      (t) => t.shift('down-right'),
      '8/8/8/8/6-B1/3*1Q4/4*2r3/8'
    ],
    ['swap colours', (t) => t.swap(), '8/8/8/5-B2/2*1q5/3*2R4/8/8']
  ] satisfies readonly [
    string,
    (transforms: ReturnType<typeof useBoardTransforms>) => void,
    string
  ][];

  for (const [label, run, placement] of cases) {
    test(`${label} updates the fairy position without advancing the turn and can be undone`, () => {
      const { h, positions, state } = mount();
      actSync(() => run(h.current.transforms));
      assert.deepStrictEqual(positions, [`${placement} ${metadata}`]);
      assert.equal(state.cleared, 1);
      assert.equal(h.current.history.canUndo, true);
      actSync(() => h.current.history.undo());
      assert.equal(positions.at(-1), original);
      assert.equal(h.current.history.canRedo, true);
      actSync(() => h.current.history.redo());
      assert.equal(positions.at(-1), `${placement} ${metadata}`);
    });
  }

  test('reverse colours keeps neutral and rotated fairy pieces and changes the side to move', () => {
    const { h, positions, state } = mount();
    actSync(() => h.current.transforms.reverse());
    assert.deepStrictEqual(positions, [
      '8/8/3*2R4/2*1q5/5-B2/8/8/8 w - - 7 12'
    ]);
    assert.equal(state.cleared, 1);
    actSync(() => h.current.history.undo());
    assert.equal(positions.at(-1), original);
  });

  test('a blocked shift in the fairy editor is a no-op and keeps the selection', () => {
    const { h, positions, state } = mount(`*1Q7/8/8/8/8/8/8/8 ${metadata}`);
    actSync(() => h.current.transforms.shift('left'));
    actSync(() => h.current.transforms.shift('up'));
    actSync(() => h.current.transforms.shift('up-right'));
    assert.deepStrictEqual(positions, []);
    assert.equal(state.cleared, 0);
    assert.equal(h.current.history.canUndo, false);
  });

  test('mirror moves named pieces and diagram symbols while preserving Popeye problem text', () => {
    const original = translatePopeye(
      'BeginProblem\nStipulation h#2\nCondition Imitator e4\nPieces White Royal Kd4\nPieces Neutral Qd3\nRemark ChessViewerSymbols d2=nB90\nTwin Move d4 e4\nEndProblem',
      'de'
    );
    const { h, positions } = mount(original);
    const board = parseFEN(original);
    const context = positionContext(original);
    assert.equal(context.language, 'de');
    actSync(() => h.current.transforms.mirror('a8-h1'));
    const reflected = positions.at(-1)!;
    assert.deepEqual(positionContext(reflected), context);
    const next = parseFEN(reflected);
    assert.equal(next[3]![4], board[4]![3]);
    assert.equal(next[3]![5], board[5]![3]);
    assert.equal(next[3]![6], 'nB90');
    assert.equal(next[4]![3], '');
    actSync(() => h.current.history.undo());
    assert.deepEqual(parseFEN(positions.at(-1)!), board);
    assert.deepEqual(positionContext(positions.at(-1)!), context);
  });

  test('a transform that leaves the fairy position unchanged creates no undo entry', () => {
    const { h, positions, state } = mount(`8/8/8/8/8/8/8/8 ${metadata}`);
    actSync(() => h.current.transforms.mirror('left-right'));
    actSync(() => h.current.transforms.swap());
    assert.deepStrictEqual(positions, []);
    assert.equal(state.cleared, 0);
    assert.equal(h.current.history.canUndo, false);
  });
});
