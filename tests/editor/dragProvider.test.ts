import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, useContext } from 'react';

import {
  DRAG_OVER_ATTR,
  type DragApi,
  DragApiCtx
} from '@/modules/board/drag/dragContext';
import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { DragProvider } from '@/modules/editor/components/DragProvider';

import { actSync } from '@tests/support/dom';
import { cleanup, render } from '@tests/support/domEnvironment';

const ROOK: ChessDragData = {
  piece: 'R',
  fromRow: 7,
  fromCol: 0,
  isFromPalette: false
};

function send(type: string, init: Record<string, unknown> = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries(init))
    Object.defineProperty(event, key, { value });
  actSync(() => {
    window.dispatchEvent(event);
  });
  return event;
}

function setup() {
  let api!: DragApi;
  let started = 0;
  const ends: unknown[][] = [];
  function Reader() {
    api = useContext(DragApiCtx);
    return null;
  }
  const view = render(
    h(DragProvider, {
      onDragStart: () => void started++,
      onDragEnd: (...args) => void ends.push(args),
      children: h(Reader, null)
    })
  );
  const squares = ['a', 'b'].map((id, col) => {
    const element = document.createElement('div');
    document.body.appendChild(element);
    api.registerDropTarget(id, element, { col });
    return element;
  });
  const ghost = document.createElement('div');
  let under: Element | null = null;
  const start = () =>
    actSync(() =>
      api.startDrag({ dragData: ROOK, ghost, halfSize: 20, pointerId: 1 })
    );
  const over = (element: Element | null) => {
    under = element;
  };
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: () => under
  });
  const marks = () => squares.map((item) => item.hasAttribute(DRAG_OVER_ATTR));
  return {
    api,
    view,
    ends,
    ghost,
    squares,
    start,
    over,
    marked: marks,
    started: () => started
  };
}

describe('dragging a piece', () => {
  let frames: Array<() => void> = [];
  const originals = {
    request: globalThis.requestAnimationFrame,
    cancel: globalThis.cancelAnimationFrame
  };
  const useFrames = () => {
    frames = [];
    globalThis.requestAnimationFrame = (run) => {
      frames.push(() => run(0));
      return frames.length;
    };
    globalThis.cancelAnimationFrame = (id) => {
      frames[id - 1] = () => {};
    };
  };
  const paint = () => {
    for (const run of frames.splice(0)) actSync(run);
  };
  afterEach(() => {
    cleanup();
    globalThis.requestAnimationFrame = originals.request;
    globalThis.cancelAnimationFrame = originals.cancel;
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  test('its picture follows the pointer once per frame', () => {
    useFrames();
    const { api, ghost, start, started } = setup();
    assert.equal(api.isDragging(), false);
    start();
    assert.equal(started(), 1);
    assert.equal(api.isDragging(), true);
    assert.equal(api.getActive(), ROOK);
    assert.equal(ghost.parentElement, document.body);
    assert.equal(
      send('pointermove', { pointerId: 1, clientX: 60, clientY: 70 })
        .defaultPrevented,
      true
    );
    send('pointermove', { pointerId: 1, clientX: 100, clientY: 50 });
    assert.equal(frames.length, 1);
    paint();
    assert.equal(ghost.style.transform, 'translate3d(80px,30px,0)');
    assert.equal(
      send('pointermove', { pointerId: 2, clientX: 1, clientY: 1 })
        .defaultPrevented,
      false
    );
    assert.equal(frames.length, 0);
    send('pointermove', { pointerId: 1, clientX: 20, clientY: 20 });
    paint();
    assert.equal(ghost.style.transform, 'translate3d(0px,0px,0)');
  });

  test('marks only the square below it and drops there', () => {
    useFrames();
    const { api, ends, ghost, squares, start, over, marked } = setup();
    const move = (element: Element | null) => {
      over(element);
      send('pointermove', { pointerId: 1, clientX: 5, clientY: 5 });
      paint();
    };
    start();
    move(squares[0]!);
    assert.deepEqual(marked(), [true, false]);
    move(squares[1]!);
    assert.deepEqual(marked(), [false, true]);
    move(null);
    assert.deepEqual(marked(), [false, false]);
    move(squares[1]!);
    send('pointerup', { pointerId: 1, clientX: 5, clientY: 5 });
    assert.deepEqual(ends, [[ROOK, 'b', { col: 1 }]]);
    assert.deepEqual(marked(), [false, false]);
    assert.equal(ghost.parentElement, null);
    assert.equal(api.isDragging(), false);
    assert.equal(api.getActive(), null);
  });

  test('a square that went away gets no data', () => {
    const { api, ends, squares, start, over } = setup();
    start();
    over(squares[0]!);
    api.unregisterDropTarget('a');
    send('pointerup', { pointerId: 1, clientX: 5, clientY: 5 });
    assert.deepEqual(ends, [[ROOK, 'a', null]]);
  });

  for (const [name, type, init] of [
    ['Escape', 'keydown', { key: 'Escape' }],
    ['a cancelled pointer', 'pointercancel', { pointerId: 1 }],
    ['leaving the window', 'blur', {}]
  ] as const)
    test(`${name} ends it without a drop`, () => {
      const { api, ends, ghost, squares, start, over } = setup();
      start();
      over(squares[0]!);
      send('keydown', { key: 'Enter' });
      send('pointercancel', { pointerId: 2 });
      assert.equal(api.isDragging(), true);
      send(type, init);
      assert.equal(api.isDragging(), false);
      assert.equal(ghost.parentElement, null);
      send('pointerup', { pointerId: 1, clientX: 5, clientY: 5 });
      assert.deepEqual(ends, []);
    });

  test('the click that ends a drop is swallowed, later ones are not', (t) => {
    const { squares, start, over } = setup();
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const drop = () => {
      start();
      over(squares[0]!);
      send('pointerup', { pointerId: 1, clientX: 5, clientY: 5 });
    };
    send('click');
    assert.equal(send('click').defaultPrevented, false);
    drop();
    const swallowed = send('click');
    assert.equal(swallowed.defaultPrevented, true);
    assert.equal(swallowed.cancelBubble, true);
    assert.equal(send('click').defaultPrevented, false);
    drop();
    t.mock.timers.tick(49);
    assert.equal(send('click').defaultPrevented, true);
    drop();
    t.mock.timers.tick(50);
    assert.equal(send('click').defaultPrevented, false);
  });

  test('closing the editor removes the picture and tells the listeners', () => {
    const { api, view, ghost, start, ends } = setup();
    let told = 0;
    const stop = api.subscribe(() => void told++);
    start();
    assert.equal(told, 1);
    view.unmount();
    assert.equal(told, 2);
    assert.equal(ghost.parentElement, null);
    assert.equal(api.isDragging(), false);
    stop();
    start();
    assert.equal(told, 2);
    send('pointerup', { pointerId: 1, clientX: 5, clientY: 5 });
    send('keydown', { key: 'Escape' });
    send('blur');
    assert.deepEqual(ends, []);
    assert.equal(api.isDragging(), true);
  });
});
