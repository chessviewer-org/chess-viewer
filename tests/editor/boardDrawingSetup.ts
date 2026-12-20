import type { RefObject } from 'react';

import { useBoardDrawing } from '@/modules/board/hooks/useBoardDrawing';

import { actSync, renderHook } from '@tests/support/dom';
import { FakeElement, fakeWindow, fire } from '@tests/support/editorEnv';

import { track } from './editorSetup';

export const mountDrawing = (
  flipped = false,
  withSize = true,
  arrowTool = false
) => {
  const grid = new FakeElement();
  if (withSize) grid.rect = { left: 0, top: 0, width: 800, height: 800 };
  const ref = { current: grid } as unknown as RefObject<HTMLElement>;
  const handle = track(
    renderHook(
      (p: { flipped: boolean }) =>
        useBoardDrawing(ref, p.flipped, arrowTool ? 'arrow' : null),
      {
        flipped
      }
    )
  );
  const calls: string[] = [];
  const press = (props: Record<string, unknown>) => {
    const event = {
      button: 2,
      pointerId: 1,
      shiftKey: false,
      altKey: false,
      clientX: 150,
      clientY: 250,
      ...props,
      preventDefault: () => calls.push('default'),
      stopPropagation: () => calls.push('stop')
    };
    handle.current.handlers.onPointerDownCapture(
      event as unknown as Parameters<
        typeof handle.current.handlers.onPointerDownCapture
      >[0]
    );
  };
  const down = (props: Record<string, unknown>) => actSync(() => press(props));
  const pointer = (
    type: string,
    clientX: number,
    clientY: number,
    buttons = 2
  ) =>
    actSync(() => {
      fire(fakeWindow, type, { pointerId: 1, clientX, clientY, buttons });
    });
  return { handle, press, down, pointer, calls, grid };
};
export const listeners = () => [
  fakeWindow.listenerCount('pointermove'),
  fakeWindow.listenerCount('pointerup'),
  fakeWindow.listenerCount('pointercancel')
];
