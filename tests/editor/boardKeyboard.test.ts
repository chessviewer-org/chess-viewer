import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';

import type { ChessBoard } from '@/lib/types';
import { useBoardKeyboard } from '@/modules/board/hooks/useBoardKeyboard';

import { actSync, renderHook } from '@tests/support/dom';

import { KINGS, KINGS_AND_QUEEN, track } from './editorSetup';

describe('useBoardKeyboard', () => {
  type Drops = unknown[][];
  interface Setup {
    board?: ChessBoard;
    flipped?: boolean;
    onActivateSquare?: (row: number, col: number) => boolean;
  }
  const keyEvent = (key: string, init: object = {}) => {
    const prevented: string[] = [];
    return {
      ...init,
      key,
      prevented,
      preventDefault: () => prevented.push('default'),
      stopPropagation: () => prevented.push('stop')
    };
  };
  const mount = ({
    board = parseFEN(KINGS),
    flipped = false,
    onActivateSquare
  }: Setup = {}) => {
    const drops: Drops = [];
    const removes: unknown[][] = [];
    const interactions = { count: 0 };
    const handle = track(
      renderHook(
        (p: { flipped: boolean }) =>
          useBoardKeyboard({
            board,
            flipped: p.flipped,
            onPieceDrop: (...args) => drops.push(args),
            onPieceRemove: (...args) => removes.push(args),
            ...(onActivateSquare && { onActivateSquare }),
            onInteract: () => interactions.count++
          }),
        { flipped }
      )
    );
    const press = (key: string, init?: object) => {
      const event = keyEvent(key, init);
      actSync(() =>
        handle.current.onKeyDown(
          event as unknown as Parameters<typeof handle.current.onKeyDown>[0]
        )
      );
      return event;
    };
    return { handle, drops, removes, interactions, press };
  };

  test('an active board tool handles keyboard activation instead of picking up pieces', () => {
    const activated: number[][] = [];
    const { handle, press, drops } = mount({
      board: parseFEN(KINGS_AND_QUEEN),
      onActivateSquare: (row, col) => {
        activated.push([row, col]);
        return true;
      }
    });
    press('ArrowDown');
    press('Enter');
    press('ArrowRight');
    press(' ');
    assert.deepEqual(activated, [
      [0, 0],
      [0, 1]
    ]);
    assert.equal(handle.current.heldFrom, null);
    assert.deepEqual(drops, []);
  });

  test('starts without a cursor or active descendant', () => {
    const { handle } = mount();
    assert.equal(handle.current.cursor, null);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.activeDescendantId, undefined);
    assert.equal(handle.current.announcement, '');
  });

  test('the first arrow lands on the top-left display corner', () => {
    const { handle, press, interactions } = mount();
    const event = press('ArrowRight');
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 0 });
    assert.equal(handle.current.activeDescendantId, 'sq-0-0');
    assert.equal(handle.current.announcement, 'a8 ');
    assert.deepStrictEqual(event.prevented, ['default']);
    assert.equal(interactions.count, 1);
  });

  test('shortcuts and unfinished text input are left to the browser', () => {
    const { handle, press, interactions } = mount();
    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { nativeEvent: { isComposing: true } }
    ])
      assert.deepEqual(press('ArrowRight', init).prevented, []);
    assert.equal(handle.current.cursor, null);
    assert.equal(interactions.count, 0);
  });

  test('flipped boards start at the opposite corner', () => {
    const { handle, press } = mount({ flipped: true });
    press('ArrowUp');
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
    assert.equal(handle.current.announcement, 'black king, h1 ');
  });

  test('arrows are clamped at every board edge without announcing', () => {
    const { handle, press } = mount();
    press('ArrowUp');
    press('ArrowUp');
    press('ArrowLeft');
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 0 });
    assert.equal(handle.current.announcement, 'a8 ');
    for (let i = 0; i < 9; i++) press('ArrowDown');
    for (let i = 0; i < 9; i++) press('ArrowRight');
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
    assert.equal(handle.current.activeDescendantId, 'sq-7-7');
  });

  test('a clamped arrow keeps the cursor object and does not rerender', () => {
    const { handle, press } = mount();
    press('ArrowUp');
    const cursor = handle.current.cursor;
    const renders = handle.renders;
    press('ArrowUp');
    assert.equal(handle.current.cursor, cursor);
    assert.equal(handle.renders, renders);
  });

  test('flipped navigation moves in display direction', () => {
    const { handle, press } = mount({ flipped: true });
    press('ArrowUp');
    press('ArrowUp');
    press('ArrowLeft');
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
    press('ArrowDown');
    press('ArrowRight');
    assert.deepStrictEqual(handle.current.cursor, { row: 6, col: 6 });
  });

  test('announcements alternate a trailing space so repeats re-announce', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    assert.equal(handle.current.announcement, 'a8 ');
    press('ArrowDown');
    assert.equal(handle.current.announcement, 'a7');
    press('ArrowDown');
    assert.equal(handle.current.announcement, 'a6 ');
  });

  test('moving onto a piece announces its name and square', () => {
    const { handle, press } = mount();
    press('ArrowLeft');
    for (let i = 0; i < 7; i++) press('ArrowDown');
    assert.equal(handle.current.announcement.trim(), 'white king, a1');
  });

  test('Enter on an empty square explains there is nothing to pick up', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    press('Enter');
    assert.equal(handle.current.heldFrom, null);
    assert.equal(
      handle.current.announcement.trim(),
      'a8 is empty, nothing to pick up'
    );
  });

  test('Enter without a cursor only prevents default', () => {
    const { handle, press, drops, interactions } = mount();
    const event = press('Enter');
    assert.deepStrictEqual(event.prevented, ['default']);
    assert.equal(interactions.count, 1);
    assert.equal(handle.current.announcement, '');
    assert.deepStrictEqual(drops, []);
  });

  const toA1 = (press: (key: string) => unknown) => {
    press('ArrowDown');
    for (let i = 0; i < 7; i++) press('ArrowDown');
  };

  test('pick up, move and place drops the piece and clears the hold', () => {
    const { handle, press, drops } = mount();
    toA1(press);
    press('Enter');
    assert.deepStrictEqual(handle.current.heldFrom, { row: 7, col: 0 });
    assert.equal(
      handle.current.announcement.trim(),
      'white king picked up from a1. Move with arrow keys, press Enter to place, Escape to cancel.'
    );
    press('ArrowUp');
    press(' ');
    assert.deepStrictEqual(drops, [['K', 7, 0, 6, 0, false]]);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.announcement.trim(), 'white king placed on a2');
  });

  test('Spacebar also activates and unrelated keys are ignored', () => {
    const { handle, press } = mount();
    toA1(press);
    press('Spacebar');
    assert.deepStrictEqual(handle.current.heldFrom, { row: 7, col: 0 });
    const other = press('a');
    assert.deepStrictEqual(other.prevented, []);
    assert.deepStrictEqual(handle.current.heldFrom, { row: 7, col: 0 });
  });

  test('Escape cancels a held piece and stops propagation', () => {
    const { handle, press, drops } = mount();
    toA1(press);
    press('Enter');
    const event = press('Escape');
    assert.deepStrictEqual(event.prevented, ['default', 'stop']);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.announcement.trim(), 'Cancelled');
    press('Enter');
    assert.deepStrictEqual(drops, []);
  });

  test('Escape with nothing held is left for other handlers', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    const event = press('Escape');
    assert.deepStrictEqual(event.prevented, []);
    assert.equal(handle.current.announcement, 'a8 ');
  });

  test('Delete and Backspace remove the piece under the cursor', () => {
    const { handle, press, removes } = mount();
    toA1(press);
    const event = press('Delete');
    assert.deepStrictEqual(removes, [[7, 0]]);
    assert.deepStrictEqual(event.prevented, ['default']);
    assert.equal(
      handle.current.announcement.trim(),
      'white king removed from a1'
    );
    press('Backspace');
    assert.deepStrictEqual(removes, [
      [7, 0],
      [7, 0]
    ]);
  });

  test('Delete on an empty square or without a cursor removes nothing', () => {
    const { press, removes, interactions } = mount();
    const idle = press('Delete');
    assert.deepStrictEqual(idle.prevented, []);
    assert.equal(interactions.count, 0);
    press('ArrowDown');
    const empty = press('Backspace');
    assert.deepStrictEqual(empty.prevented, ['default']);
    assert.deepStrictEqual(removes, []);
  });

  test('blur clears the cursor and drops a board-held piece', () => {
    const { handle, press, drops } = mount();
    toA1(press);
    press('Enter');
    actSync(() => handle.current.onBlur());
    assert.equal(handle.current.cursor, null);
    assert.equal(handle.current.heldFrom, null);
    press('ArrowDown');
    press('Enter');
    assert.equal(
      handle.current.announcement.trim().endsWith('nothing to pick up'),
      true
    );
    assert.deepStrictEqual(drops, []);
  });

  test('a palette piece survives blur and is placed from the palette', () => {
    const { handle, press, drops } = mount();
    actSync(() => handle.current.pickUpFromPalette('Q'));
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 0 });
    assert.equal(handle.current.heldFrom, null);
    assert.equal(
      handle.current.announcement.trim(),
      'white queen selected. Move to a square with arrow keys, press Enter to place, Escape to cancel.'
    );
    actSync(() => handle.current.onBlur());
    assert.equal(handle.current.cursor, null);
    press('ArrowRight');
    press('ArrowRight');
    press('Enter');
    assert.deepStrictEqual(drops, [['Q', undefined, undefined, 0, 1, true]]);
    assert.equal(
      handle.current.announcement.trim(),
      'white queen placed on b8'
    );
  });

  test('picking from the palette keeps an existing cursor', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    press('ArrowDown');
    actSync(() => handle.current.pickUpFromPalette('r'));
    assert.deepStrictEqual(handle.current.cursor, { row: 1, col: 0 });
  });

  test('picking from the palette on a flipped board starts at h1', () => {
    const { handle } = mount({ flipped: true });
    actSync(() => handle.current.pickUpFromPalette('r'));
    assert.deepStrictEqual(handle.current.cursor, { row: 7, col: 7 });
  });

  test('clearHeld drops the hold and the cursor', () => {
    const { handle, press } = mount();
    toA1(press);
    press('Enter');
    actSync(() => handle.current.clearHeld());
    assert.equal(handle.current.cursor, null);
    assert.equal(handle.current.heldFrom, null);
    assert.equal(handle.current.activeDescendantId, undefined);
  });

  test('flipping the board keeps the cursor on the same board square', () => {
    const { handle, press } = mount();
    press('ArrowDown');
    press('ArrowRight');
    handle.rerender({ flipped: true });
    assert.deepStrictEqual(handle.current.cursor, { row: 0, col: 1 });
    press('ArrowUp');
    assert.deepStrictEqual(handle.current.cursor, { row: 1, col: 1 });
  });

  test('the result is stable while inputs are unchanged', () => {
    const board = parseFEN(KINGS);
    const onPieceDrop = () => {};
    const h = track(
      renderHook(
        (p: { flipped: boolean }) =>
          useBoardKeyboard({ board, flipped: p.flipped, onPieceDrop }),
        { flipped: false }
      )
    );
    const before = h.current;
    h.rerender({ flipped: false });
    assert.equal(h.current, before);
    h.rerender({ flipped: true });
    assert.notEqual(h.current.onKeyDown, before.onKeyDown);
  });

  test('missing callbacks do not break placing or removing', () => {
    const h = track(
      renderHook(() =>
        useBoardKeyboard({ board: parseFEN(KINGS), flipped: false })
      )
    );
    const key = (k: string) =>
      actSync(() =>
        h.current.onKeyDown(
          keyEvent(k) as unknown as Parameters<typeof h.current.onKeyDown>[0]
        )
      );
    for (let i = 0; i < 8; i++) key('ArrowDown');
    key('Enter');
    key('Enter');
    key('Delete');
    assert.equal(h.current.heldFrom, null);
  });
});
