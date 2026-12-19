import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { parseFEN, positionContext } from '@/lib/chess/fenParser';
import type { PreviewMove } from '@/lib/engines/core/types';
import { useTreeNavigation } from '@/modules/analysis/hooks/useTreeNavigation';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import {
  appendAnalysisPosition,
  createAnalysisTree
} from '@/modules/analysis/tree/operations';

import { actSync, renderHook } from '@tests/support/dom';

import { AFTER_D4_FEN, AFTER_E4_FEN } from './engineSessionSetup';

describe('useTreeNavigation', () => {
  const snapshot = (fen: string) => ({
    board: parseFEN(fen),
    metadata: positionContext(fen)
  });
  const root = createAnalysisTree(snapshot(STARTING_FEN));
  const afterE4Tree = appendAnalysisPosition(root, snapshot(AFTER_E4_FEN));
  const branched = appendAnalysisPosition(
    { ...afterE4Tree, current: 0 },
    snapshot(AFTER_D4_FEN)
  );
  const D5_FEN = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

  function mount(initial: AnalysisTree, backup: AnalysisTree | null = null) {
    const applied: AnalysisTree[] = [];
    const backups: Array<AnalysisTree | null> = [];
    const hook = renderHook(
      (p: { tree: AnalysisTree; backup: AnalysisTree | null }) =>
        useTreeNavigation({
          tree: p.tree,
          applyTree: (tree) => applied.push(tree),
          historyBackup: p.backup,
          setHistoryBackup: (value) => backups.push(value)
        }),
      { tree: initial, backup }
    );
    return { hook, applied, backups };
  }

  test('at the root only redo is available', () => {
    const { hook } = mount({ ...afterE4Tree, current: 0 });
    assert.equal(hook.current.canUndo, false);
    assert.equal(hook.current.canRedo, true);
    hook.unmount();
  });

  test('at the end of a line only undo is available', () => {
    const { hook } = mount(afterE4Tree);
    assert.equal(hook.current.canUndo, true);
    assert.equal(hook.current.canRedo, false);
    hook.unmount();
  });

  test('undo selects the parent and redo moves to the next node', () => {
    const { hook, applied } = mount(afterE4Tree);
    actSync(() => hook.current.undo());
    assert.deepEqual(
      applied.map((tree) => tree.current),
      [0]
    );
    hook.rerender({ tree: { ...afterE4Tree, current: 0 }, backup: null });
    actSync(() => hook.current.redo());
    assert.deepEqual(
      applied.map((tree) => tree.current),
      [0, 1]
    );
    hook.unmount();
  });

  test('redo prefers the most recently visited branch', () => {
    const { hook, applied } = mount({ ...branched, current: 0 });
    assert.equal(branched.preferred[0], 2);
    actSync(() => hook.current.redo());
    assert.deepEqual(
      applied.map((tree) => tree.current),
      [2]
    );
    hook.unmount();
  });

  test('undo at the root and redo at the end do nothing', () => {
    const atRoot = mount(root);
    actSync(() => atRoot.hook.current.undo());
    actSync(() => atRoot.hook.current.redo());
    assert.deepEqual(atRoot.applied, []);
    atRoot.hook.unmount();
    const atEnd = mount(afterE4Tree);
    actSync(() => atEnd.hook.current.redo());
    assert.deepEqual(atEnd.applied, []);
    atEnd.hook.unmount();
  });

  test('jumpTo selects a node and returns the same tree for unknown ids', () => {
    const { hook, applied } = mount(afterE4Tree);
    actSync(() => hook.current.jumpTo(0));
    actSync(() => hook.current.jumpTo(99));
    assert.equal(applied[0]?.current, 0);
    assert.equal(applied[1], afterE4Tree);
    hook.unmount();
  });

  test('playLine clears the history backup and plays the line up to the chosen ply', () => {
    const { hook, applied, backups } = mount(root);
    const e4: PreviewMove = {
      text: 'e4',
      board: parseFEN(AFTER_E4_FEN),
      fen: AFTER_E4_FEN
    };
    const d5: PreviewMove = {
      text: 'd5',
      board: parseFEN(D5_FEN),
      fen: D5_FEN
    };
    actSync(() => hook.current.playLine([e4, d5], 0));
    assert.deepEqual(backups, [null]);
    assert.equal(applied[0]?.current, 1);
    assert.equal(applied[0]?.nodes[1]?.note.text, 'e4');
    assert.equal(applied[0]?.nodes[2], undefined);
    actSync(() => hook.current.playLine([e4, d5], 5));
    assert.equal(applied[1], root);
    hook.unmount();
  });

  test('editHistory backs up the tree before applying a real edit', () => {
    const { hook, applied, backups } = mount(branched);
    actSync(() => hook.current.editHistory({ type: 'delete', id: 1 }));
    assert.deepEqual(backups, [branched]);
    assert.equal(applied[0]?.nodes[1], undefined);
    hook.unmount();
  });

  test('editHistory with no effect neither applies nor backs up', () => {
    const { hook, applied, backups } = mount(branched);
    actSync(() => hook.current.editHistory({ type: 'delete', id: 99 }));
    assert.deepEqual(applied, []);
    assert.deepEqual(backups, []);
    hook.unmount();
  });

  test('restoreHistoryEdit re-applies the backup and clears it', () => {
    const { hook, applied, backups } = mount(afterE4Tree, branched);
    assert.equal(hook.current.canRestoreHistoryEdit, true);
    actSync(() => hook.current.restoreHistoryEdit());
    assert.deepEqual(applied, [branched]);
    assert.deepEqual(backups, [null]);
    hook.unmount();
  });

  test('restoreHistoryEdit without a backup does nothing', () => {
    const { hook, applied, backups } = mount(afterE4Tree);
    assert.equal(hook.current.canRestoreHistoryEdit, false);
    actSync(() => hook.current.restoreHistoryEdit());
    assert.deepEqual(applied, []);
    assert.deepEqual(backups, []);
    hook.unmount();
  });
});
