import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { DragApi, DragSession } from '@/modules/board/drag/dragContext';
import type { ChessDragData } from '@/modules/board/drag/dragDropConstants';
import { createGhost } from '@/modules/board/drag/dragGhost';
import { useDraggable, useDroppable } from '@/modules/board/hooks/useDragDrop';

import { renderHook } from '@tests/support/dom';
import { actSync } from '@tests/support/dom';
import { FakeElement, fire, renderUnder } from '@tests/support/editorEnv';

import { mounted } from './editorSetup';

describe('createGhost', () => {
  test('builds a fixed, inert, centred drag image', () => {
    const { ghost, half } = createGhost('/p/K.svg', 60, 100, 50);
    const fake = ghost as unknown as FakeElement;
    assert.equal(half, 30);
    assert.equal(fake.attributes.get('aria-hidden'), 'true');
    assert.equal(
      fake.style.cssText,
      'position:fixed;top:0;left:0;width:60px;height:60px;pointer-events:none;z-index:9999;will-change:transform;contain:strict;transform:translate3d(70px,20px,0)'
    );
    const img = fake.children[0]!;
    assert.equal(fake.children.length, 1);
    assert.equal(img.src, '/p/K.svg');
    assert.equal(img.draggable, false);
    assert.equal(
      img.style.cssText,
      'width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-select:none'
    );
  });
});

describe('useDraggable and useDroppable', () => {
  const DATA: ChessDragData = {
    piece: 'K',
    fromRow: 7,
    fromCol: 0,
    isFromPalette: false
  };
  const makeApi = () => {
    const state = {
      started: [] as DragSession[],
      active: null as ChessDragData | null,
      inProgress: false,
      listeners: new Set<() => void>(),
      registered: [] as unknown[][],
      unregistered: [] as string[]
    };
    const api: DragApi = {
      startDrag: (session) => state.started.push(session),
      isDragging: () => state.inProgress,
      getActive: () => state.active,
      subscribe: (listener) => {
        state.listeners.add(listener);
        return () => state.listeners.delete(listener);
      },
      registerDropTarget: (...args) => state.registered.push(args),
      unregisterDropTarget: (id) => state.unregistered.push(id)
    };
    return { api, state };
  };
  const mount = (options: Partial<Parameters<typeof useDraggable>[0]> = {}) => {
    const { api, state } = makeApi();
    const el = new FakeElement();
    el.rect = { left: 0, top: 0, width: 60, height: 40 };
    const handle = renderUnder(api, () =>
      useDraggable({ data: DATA, imageSrc: '/p/K.svg', ...options })
    );
    mounted.push(handle);
    const down = (props: Record<string, unknown> = {}) =>
      handle.current.onPointerDown({
        isPrimary: true,
        button: 0,
        pointerType: 'mouse',
        pointerId: 7,
        clientX: 100,
        clientY: 100,
        currentTarget: el,
        ...props
      } as unknown as Parameters<typeof handle.current.onPointerDown>[0]);
    const move = (x: number, y: number, pointerId = 7) =>
      fire(el, 'pointermove', { clientX: x, clientY: y, pointerId });
    return { handle, el, state, down, move };
  };

  test('a mouse drag starts after passing the threshold', () => {
    const { el, state, down, move } = mount();
    down();
    assert.equal(el.hasPointerCapture(7), true);
    move(102, 102);
    assert.equal(state.started.length, 0);
    const event = move(110, 100);
    assert.equal(event.defaultPrevented, true);
    assert.equal(state.started.length, 1);
    const [session] = state.started;
    assert.equal(session!.dragData, DATA);
    assert.equal(session!.halfSize, 30);
    assert.equal(session!.pointerId, 7);
    assert.equal(
      (session!.ghost as unknown as FakeElement).style.cssText.endsWith(
        'transform:translate3d(80px,70px,0)'
      ),
      true
    );
    assert.equal(el.hasPointerCapture(7), false);
    move(200, 200);
    assert.equal(state.started.length, 1);
  });

  test('moves from another pointer are ignored', () => {
    const { state, down, move } = mount();
    down();
    move(300, 300, 8);
    assert.equal(state.started.length, 0);
  });

  test('releasing or cancelling before the threshold ends tracking', () => {
    for (const type of ['pointerup', 'pointercancel']) {
      const { el, state, down, move } = mount();
      down();
      fire(el, type);
      assert.equal(el.hasPointerCapture(7), false);
      move(300, 300);
      assert.equal(state.started.length, 0);
    }
  });

  test('guards reject imageless, secondary and busy drags', () => {
    const cases: [Parameters<typeof mount>[0], Record<string, unknown>][] = [
      [{ imageSrc: null }, {}],
      [{}, { isPrimary: false }],
      [{}, { button: 2 }]
    ];
    for (const [options, props] of cases) {
      const { el, state, down, move } = mount(options);
      down(props);
      move(300, 300);
      assert.equal(el.captured.size, 0);
      assert.equal(state.started.length, 0);
    }
    const busy = mount();
    busy.state.inProgress = true;
    busy.down();
    busy.move(300, 300);
    assert.equal(busy.el.captured.size, 0);
    assert.equal(busy.state.started.length, 0);
  });

  test('touch drags need a hold and scale the ghost', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { state, down } = mount();
    down({ pointerType: 'touch' });
    t.mock.timers.tick(199);
    assert.equal(state.started.length, 0);
    t.mock.timers.tick(1);
    assert.equal(state.started.length, 1);
    assert.equal(state.started[0]!.halfSize, 42);
    assert.equal(
      (
        state.started[0]!.ghost as unknown as FakeElement
      ).style.cssText.endsWith('transform:translate3d(58px,58px,0)'),
      true
    );
  });

  test('touch movement past the threshold before the hold cancels it', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { el, state, down, move } = mount();
    down({ pointerType: 'touch' });
    const event = move(100, 111);
    assert.equal(event.defaultPrevented, false);
    assert.equal(el.captured.size, 0);
    t.mock.timers.tick(500);
    assert.equal(state.started.length, 0);
  });

  test('small touch jitter does not cancel the hold', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { state, down, move } = mount();
    down({ pointerType: 'touch' });
    move(103, 103);
    t.mock.timers.tick(200);
    assert.equal(state.started.length, 1);
  });

  test('lifting a finger before the hold clears the timer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { el, state, down } = mount();
    down({ pointerType: 'touch' });
    fire(el, 'pointerup');
    t.mock.timers.tick(500);
    assert.equal(state.started.length, 0);
  });

  test('the latest drag data is used when the drag begins', () => {
    const { api, state } = makeApi();
    const el = new FakeElement();
    el.rect = { left: 0, top: 0, width: 60, height: 40 };
    let data: ChessDragData = DATA;
    const handle = renderUnder(api, () =>
      useDraggable({ data, imageSrc: '/q.svg' })
    );
    mounted.push(handle);
    data = { ...DATA, piece: 'Q' };
    handle.rerender(api);
    handle.current.onPointerDown({
      isPrimary: true,
      button: 0,
      pointerType: 'mouse',
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      currentTarget: el
    } as unknown as Parameters<typeof handle.current.onPointerDown>[0]);
    fire(el, 'pointermove', { clientX: 20, clientY: 0, pointerId: 1 });
    assert.equal(state.started[0]!.dragData.piece, 'Q');
  });

  test('isDragging follows the active drag through the subscription', () => {
    const { handle, state } = mount();
    assert.equal(handle.current.isDragging, false);
    state.active = { ...DATA };
    actSync(() => state.listeners.forEach((listener) => listener()));
    assert.equal(handle.current.isDragging, true);
    state.active = { ...DATA, fromCol: 1 };
    actSync(() => state.listeners.forEach((listener) => listener()));
    assert.equal(handle.current.isDragging, false);
    state.active = { ...DATA, isFromPalette: true };
    actSync(() => state.listeners.forEach((listener) => listener()));
    assert.equal(handle.current.isDragging, false);
  });

  test('unmounting unsubscribes from drag changes', () => {
    const { handle, state } = mount();
    assert.equal(state.listeners.size, 1);
    void handle.unmount();
    assert.equal(state.listeners.size, 0);
  });

  test('touchRef blocks scrolling only while a drag is in progress', () => {
    const { handle, state } = mount();
    const first = new FakeElement();
    handle.current.touchRef(first as unknown as HTMLElement);
    assert.equal(fire(first, 'touchmove').defaultPrevented, false);
    state.inProgress = true;
    assert.equal(fire(first, 'touchmove').defaultPrevented, true);
    const second = new FakeElement();
    handle.current.touchRef(second as unknown as HTMLElement);
    assert.equal(fire(first, 'touchmove').defaultPrevented, false);
    assert.equal(fire(second, 'touchmove').defaultPrevented, true);
    handle.current.touchRef(null);
    assert.equal(fire(second, 'touchmove').defaultPrevented, false);
  });

  test('a piece outside a board that can be edited never blocks scrolling', () => {
    const handle = renderHook(() =>
      useDraggable({
        data: { piece: 'K', fromRow: 0, fromCol: 0, isFromPalette: false },
        imageSrc: '/wK.svg'
      })
    );
    const element = new FakeElement();
    handle.current.touchRef(element as unknown as HTMLElement);
    assert.equal(fire(element, 'touchmove').defaultPrevented, false);
    assert.equal(handle.current.isDragging, false);
    handle.unmount();
  });

  const mountDroppable = (id: string, data: Record<string, unknown>) => {
    const { api, state } = makeApi();
    const handle = renderUnder(api, () => useDroppable({ id, data }));
    mounted.push(handle);
    return { api, state, handle };
  };

  test('droppable registers on attach and unregisters on detach', () => {
    const { state, handle } = mountDroppable('sq-1', { row: 1, col: 2 });
    const el = new FakeElement();
    handle.current(el as unknown as HTMLElement);
    assert.deepStrictEqual(state.registered, [
      ['sq-1', el, { row: 1, col: 2 }]
    ]);
    handle.current(null);
    assert.deepStrictEqual(state.unregistered, ['sq-1']);
  });

  test('the droppable ref is stable per id and reads the latest data', () => {
    const { state, handle } = mountDroppable('sq-1', { row: 1, col: 2 });
    const ref = handle.current;
    const next = makeApi();
    handle.rerender(next.api);
    assert.equal(handle.current, ref);
    const el = new FakeElement();
    ref(el as unknown as HTMLElement);
    assert.deepStrictEqual(state.registered, []);
    assert.deepStrictEqual(next.state.registered, [
      ['sq-1', el, { row: 1, col: 2 }]
    ]);
  });
});
