import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { type ComponentChildren, createElement } from 'preact';
import type { ComponentProps } from 'react';

import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { useDraggable, useDroppable } from '@/modules/board/hooks/useDragDrop';
import { useDisplayedDrop } from '@/modules/editor/hooks/useDisplayedDrop';
import { useDragState } from '@/modules/editor/hooks/useDragState';
import { useInteractiveBoard } from '@/modules/editor/hooks/useInteractiveBoard';

import { actSync, type HookHandle, renderHookInside } from '@tests/support/dom';
import {
  fakeDocument,
  FakeElement,
  fakeWindow,
  fire,
  resetFakeDom
} from '@tests/support/editorEnv';
import { restoreStubs, stubProperty } from '@tests/support/globals';

const START = '4k3/8/8/8/8/8/P7/4K3 w - - 0 1';
const POINTER = 7;

const PALETTE_QUEEN: ChessDragData = {
  piece: 'Q',
  fromRow: undefined,
  fromCol: undefined,
  isFromPalette: true
};
const BOARD_PAWN: ChessDragData = {
  piece: 'P',
  fromRow: 6,
  fromCol: 0,
  isFromPalette: false
};

const noop = () => {};
const mounted: HookHandle<boolean, unknown>[] = [];

afterEach(() => {
  for (const handle of mounted.splice(0)) handle.unmount();
  resetFakeDom();
  restoreStubs();
});

function mountEditor(enforcing = false) {
  const fens: string[] = [];
  const notices: [string, string][] = [];
  function Editor({
    rules,
    children
  }: {
    rules: boolean;
    children?: ComponentChildren;
  }) {
    const board = useInteractiveBoard(
      START,
      (fen) => fens.push(fen),
      'standard'
    );
    const { drop } = useDisplayedDrop({
      fen: fens.at(-1) ?? START,
      board: board.board,
      variant: 'standard',
      enforcing: rules,
      turnOpen: true,
      askPromotion: noop,
      handlePieceDrop: board.handlePieceDrop,
      handlePieceRemove: board.handlePieceRemove,
      commitPosition: board.commitPosition,
      movePopeyePiece: noop,
      showAnimation: noop,
      clearAnimation: noop,
      onNotify: (message, type) => notices.push([message, type])
    });
    const { DragProvider, onDragEnd } = useDragState({
      handlePieceDrop: drop
    });
    return createElement(
      DragProvider,
      { onDragEnd } as ComponentProps<typeof DragProvider>,
      children
    );
  }

  const handle = renderHookInside(
    (probe, rules: boolean) => createElement(Editor, { rules }, probe),
    () => ({
      palette: useDraggable({ data: PALETTE_QUEEN, imageSrc: '/q.svg' }),
      pawn: useDraggable({ data: BOARD_PAWN, imageSrc: '/p.svg' }),
      c3: useDroppable({ id: 'sq-5-2', data: { row: 5, col: 2 } }),
      a3: useDroppable({ id: 'sq-5-0', data: { row: 5, col: 0 } })
    }),
    enforcing
  );
  mounted.push(handle);

  const c3 = new FakeElement();
  const a3 = new FakeElement();
  actSync(() => {
    handle.current.c3(c3 as unknown as HTMLElement);
    handle.current.a3(a3 as unknown as HTMLElement);
  });

  let under: FakeElement | null = null;
  stubProperty(fakeDocument, 'elementFromPoint', () => ({
    closest: () => under
  }));

  const press = (
    drag: { onPointerDown: (event: never) => void },
    pointerId = POINTER
  ) => {
    const source = new FakeElement();
    source.rect = { left: 0, top: 0, width: 40, height: 40 };
    drag.onPointerDown({
      isPrimary: true,
      button: 0,
      pointerType: 'mouse',
      pointerId,
      clientX: 0,
      clientY: 0,
      currentTarget: source
    } as never);
    actSync(() => {
      fire(source, 'pointermove', { clientX: 50, clientY: 50, pointerId });
    });
  };
  const release = (target: FakeElement | null, pointerId = POINTER) => {
    under = target;
    actSync(() => {
      fire(fakeWindow, 'pointerup', { clientX: 90, clientY: 90, pointerId });
    });
  };
  return { handle, fens, notices, press, release, c3, a3 };
}

describe('dragging through the real provider, hooks and board state', () => {
  test('a palette piece dropped on a square is added to the position', () => {
    const { handle, fens, press, release, c3 } = mountEditor();
    press(handle.current.palette);
    release(c3);
    assert.deepStrictEqual(fens, ['4k3/8/8/8/8/2Q5/P7/4K3 w - - 0 1']);
  });

  test('consecutive drags build on the latest position', () => {
    const { handle, fens, notices, press, release, c3, a3 } = mountEditor();
    press(handle.current.palette);
    release(c3);
    press(handle.current.pawn);
    release(a3);
    assert.deepStrictEqual(fens, [
      '4k3/8/8/8/8/2Q5/P7/4K3 w - - 0 1',
      '4k3/8/8/8/8/P1Q5/8/4K3 b - - 0 1'
    ]);
    assert.deepStrictEqual(notices, []);
  });

  test('a board piece dropped on another square moves there', () => {
    const { handle, fens, press, release, a3 } = mountEditor();
    press(handle.current.pawn);
    release(a3);
    assert.deepStrictEqual(fens, ['4k3/8/8/8/8/P7/8/4K3 b - - 0 1']);
  });

  test('a board piece released off the board stays on its square', () => {
    const { handle, fens, press, release } = mountEditor();
    press(handle.current.pawn);
    assert.equal(handle.current.pawn.isDragging, true);
    release(null);
    assert.deepStrictEqual(fens, []);
    assert.equal(handle.current.pawn.isDragging, false);
  });

  test('a palette piece dropped on the same piece changes nothing', () => {
    const { handle, fens, press, release, c3 } = mountEditor();
    press(handle.current.palette);
    release(c3);
    press(handle.current.palette);
    release(c3);
    assert.deepStrictEqual(fens, ['4k3/8/8/8/8/2Q5/P7/4K3 w - - 0 1']);
  });

  test('a pointer cancellation clears an active drag without placing a piece', () => {
    const { handle, fens, press, release, c3 } = mountEditor();
    press(handle.current.palette);
    assert.equal(handle.current.palette.isDragging, true);
    actSync(() => {
      fire(fakeWindow, 'pointercancel', { pointerId: POINTER });
    });
    assert.equal(handle.current.palette.isDragging, false);
    release(c3);
    assert.deepStrictEqual(fens, []);
  });

  test('Escape cancels a drag so its release does nothing', () => {
    const { handle, fens, press, release, c3 } = mountEditor();
    press(handle.current.palette);
    actSync(() => {
      fire(fakeWindow, 'keydown', { key: 'Escape' });
    });
    release(c3);
    assert.deepStrictEqual(fens, []);
  });

  test('another pointer cannot finish the drag', () => {
    const { handle, fens, press, release, c3 } = mountEditor();
    press(handle.current.palette);
    release(c3, POINTER + 1);
    assert.deepStrictEqual(fens, []);
    release(c3);
    assert.deepStrictEqual(fens, ['4k3/8/8/8/8/2Q5/P7/4K3 w - - 0 1']);
  });

  test('enforced rules block palette drops and explain why', () => {
    const { handle, fens, notices, press, release, c3 } = mountEditor(true);
    press(handle.current.palette);
    release(c3);
    assert.deepStrictEqual(fens, []);
    assert.deepStrictEqual(notices, [
      ['Turn off "Enforce chess rules" to add pieces from the palette.', 'info']
    ]);
  });

  test('enforced rules reject an illegal pawn drag and accept a legal one', () => {
    const { handle, fens, press, release, c3, a3 } = mountEditor(true);
    press(handle.current.pawn);
    release(c3);
    assert.deepStrictEqual(fens, []);
    press(handle.current.pawn);
    release(a3);
    assert.deepStrictEqual(fens, ['4k3/8/8/8/8/P7/8/4K3 b - - 0 1']);
  });

  test('turning rules off allows a palette drop previously blocked', () => {
    const { handle, fens, press, release, c3 } = mountEditor(true);
    press(handle.current.palette);
    release(c3);
    assert.deepStrictEqual(fens, []);
    handle.rerender(false);
    press(handle.current.palette);
    release(c3);
    assert.deepStrictEqual(fens, ['4k3/8/8/8/8/2Q5/P7/4K3 w - - 0 1']);
  });
});
