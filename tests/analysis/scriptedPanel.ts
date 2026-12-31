import { afterEach, beforeEach } from 'node:test';
import { parseFEN, positionContext } from 'problemist/fairy';
import { type ComponentType, createElement as h } from 'react';

import type { BoardArrow } from '@/lib/engines/core/arrows';
import type { BaseAnalysisProps } from '@/modules/analysis/components/panelProps';
import { createAnalysisTree } from '@/modules/analysis/tree/operations';

import { settle, waitFor } from '@tests/support/appHarness';
import { cleanup, render, screen } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal } from '@tests/support/globals';

export const FEN = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';

export class ScriptedWorker {
  static started: ScriptedWorker[] = [];
  readonly sent: unknown[] = [];
  port: MessagePort | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor() {
    ScriptedWorker.started.push(this);
  }

  postMessage(message: unknown, transfer: MessagePort[] = []) {
    this.sent.push(message);
    this.port ??= transfer[0] ?? null;
  }

  async say(...messages: unknown[]) {
    for (const data of messages) this.onmessage?.({ data });
    await settle();
  }

  terminate() {
    this.port?.close();
  }
}

export let notices: unknown[] = [];
export let arrows: readonly BoardArrow[] = [];

export let openPosition: (fen: string) => void;

export async function open(
  Panel: ComponentType<BaseAnalysisProps>,
  fen = FEN
): Promise<ScriptedWorker> {
  const props = {
    active: true,
    rulesEnabled: true,
    onRulesChange: () => {},
    fen,
    id: 'panel',
    onClose: () => {},
    closing: false,
    entering: false,
    onNotify: (...notice: unknown[]) => notices.push(notice),
    onPlay: () => {},
    onArrows: (next: readonly BoardArrow[]) => {
      arrows = next;
    },
    history: {
      tree: createAnalysisTree({
        board: parseFEN(fen),
        metadata: positionContext(fen)
      }),
      onSelect: () => {},
      onEdit: () => {},
      canRestore: false,
      onRestore: () => {}
    },
    pieceStyle: 'cburnett',
    lightSquare: '#fff',
    darkSquare: '#000',
    flipped: false
  } as unknown as BaseAnalysisProps;
  const { rerender } = render(h(Panel, props));
  openPosition = (next) => rerender(h(Panel, { ...props, fen: next }));
  return waitFor(() => ScriptedWorker.started[0], 'the engine to start');
}

export const button = (name: string) =>
  screen.getByRole('button', { name }) as unknown as HTMLButtonElement;
export const progress = () =>
  screen.getByRole('progressbar').getAttribute('aria-valuenow');
export const status = () => screen.getAllByRole('status')[0]!.textContent;
export const enabled = (...names: string[]) =>
  names.map((name) => !button(name).disabled);

beforeEach(() => {
  notices = [];
  arrows = [];
  ScriptedWorker.started = [];
  localStorage.clear();
  stubGlobal('Worker', ScriptedWorker);
});
afterEach(async () => {
  cleanup();
  await settle();
  restoreStubs();
});
