import { type TestContext } from 'node:test';

import type { PreviewMove, SolutionLine } from '@/lib/engines/core/types';
import type { ChessBoard } from '@/lib/types';
import { useMovePreview } from '@/modules/analysis/preview/hooks/useMovePreview';

import { actSync, renderHook } from '@tests/support/dom';
import { win } from '@tests/support/engineSessionEnv';
import { stubGlobal, stubProperty } from '@tests/support/globals';

import {
  FakeElement,
  type Rect,
  rect,
  trackListeners
} from './engineSessionSetup';

const emptyBoard = (): ChessBoard =>
  Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => ''));
const move = (text: string): PreviewMove => ({
  text,
  board: emptyBoard()
});
export const solutions = (): SolutionLine[] => [
  {
    id: 1,
    key: 'k1',
    moves: [move('Qa1'), move('Qb2')],
    variations: [{ id: 7, text: 'Kc3', moves: [move('Kc3')] }]
  }
];

interface Scene {
  ratio: number;
  innerHeight: number;
  innerWidth: number;
  scrollY: number;
  scrollHeight: number;
  row: Rect;
  panel: Rect | null;
  move: Rect;
  connected: boolean;
}

const defaults = (): Scene => ({
  ratio: 1,
  innerHeight: 900,
  innerWidth: 1000,
  scrollY: 0,
  scrollHeight: 900,
  row: rect(0, 80, 400, 20),
  panel: rect(0, 0, 400, 900),
  move: rect(50, 80),
  connected: true
});

export function setup(t: TestContext, patch: Partial<Scene> = {}) {
  const scene = { ...defaults(), ...patch };
  stubGlobal('Element', FakeElement);
  stubGlobal('document', {
    documentElement: {
      get scrollHeight() {
        return scene.scrollHeight;
      }
    }
  });
  stubProperty(win, 'devicePixelRatio', scene.ratio);
  stubProperty(win, 'innerHeight', scene.innerHeight);
  stubProperty(win, 'innerWidth', scene.innerWidth);
  stubProperty(win, 'scrollY', scene.scrollY);
  const scrolls: unknown[][] = [];
  stubProperty(win, 'scrollBy', (...args: unknown[]) => scrolls.push(args));
  const frames: Array<() => void> = [];
  stubGlobal('requestAnimationFrame', (callback: () => void) =>
    frames.push(callback)
  );
  const element = Object.defineProperty(
    Object.assign(new FakeElement(), {
      getBoundingClientRect: () => scene.move,
      closest: (selector: string) => {
        if (selector === '[data-solution-row]')
          return { getBoundingClientRect: () => scene.row };
        if (selector === '[data-analysis-panel]')
          return scene.panel && { getBoundingClientRect: () => scene.panel };
        throw new Error(selector);
      }
    }),
    'isConnected',
    { get: () => scene.connected }
  ) as unknown as HTMLElement;
  const flushFrame = () => {
    const batch = frames.splice(0);
    actSync(() => batch.forEach((frame) => frame()));
  };
  return {
    scene,
    element,
    scrolls,
    flushFrame,
    listeners: trackListeners(t, win)
  };
}

export const inContainer = (child: unknown) => ({
  current: {
    contains: (node: unknown) => node === child
  } as unknown as HTMLElement
});

interface Props {
  active: boolean;
  lines: SolutionLine[];
}

export function mountPreview(
  container: ReturnType<typeof inContainer>,
  lines = solutions()
) {
  return renderHook(
    (p: Props) => useMovePreview(p.active, p.lines, container),
    { active: true, lines }
  );
}

export const LOCATION = { solutionId: 1, moveIndex: 1 };
export const awayFromMoves = () =>
  Object.assign(new FakeElement(), { closest: () => null });
