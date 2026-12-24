import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { parseFEN } from 'problemist/fairy';
import { type ComponentProps, createElement as h, type ReactNode } from 'react';

import { createAnalysisTree } from '@/modules/analysis/tree/operations';
import { BoardCoordinates } from '@/modules/editor/components/BoardCoordinates';
import { EditorBoardStage } from '@/modules/editor/components/EditorBoardStage';
import { EditorSidePanel } from '@/modules/editor/components/EditorSidePanel';
import { DatabaseSearchPanel } from '@/modules/editor/database/DatabaseSearchPanel';

import { snapshot } from '@tests/analysis/analysisFixtures';
import { settle } from '@tests/support/appHarness';
import { actAsync } from '@tests/support/dom';
import {
  cleanup,
  layout,
  render,
  screen,
  type TestElement
} from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

afterEach(() => {
  cleanup();
  restoreStubs();
});

describe('the board coordinates', () => {
  const place = (top: number) => ({ top, left: 0, width: 10, height: 10 });

  function open(textTop: () => number) {
    const measured: unknown[] = [];
    stubProperty(document, 'createRange', (() => ({
      selectNodeContents: (node: TestElement) =>
        measured.push(node.textContent),
      getBoundingClientRect: () => place(textTop())
    })) as never);
    const view = render(h(BoardCoordinates, { flipped: false }));
    const files = document.querySelector('.editorFiles')!;
    const overhang = () =>
      (files as unknown as HTMLElement).style.getPropertyValue(
        '--coordinate-text-overhang'
      );
    return { view, files, overhang, measured };
  }

  test('lift their text by what the font adds above the line', async () => {
    let top = -3;
    const { view, files, overhang, measured } = open(() => top);
    assert.equal(overhang(), '3px');
    assert.equal(measured[0], 'a');
    layout(files.firstElementChild!, place(20));
    top = 15;
    await actAsync(() => settle());
    assert.equal(overhang(), '5px');
    top = 14;
    layout(files.parentElement!, place(0));
    assert.equal(overhang(), '6px');
    top = 13;
    document.fonts.dispatchEvent(new Event('loadingdone'));
    assert.equal(overhang(), '7px');
    const calls = measured.length;
    view.unmount();
    document.fonts.dispatchEvent(new Event('loadingdone'));
    layout(view.container, place(1));
    assert.equal(measured.length, calls);
  });

  test('stop listening when the board has gone', (t) => {
    const disconnect = t.mock.method(ResizeObserver.prototype, 'disconnect');
    const added = t.mock.method(document.fonts, 'addEventListener');
    const removed = t.mock.method(document.fonts, 'removeEventListener');
    const { view } = open(() => 0);
    view.unmount();
    assert.equal(disconnect.mock.callCount(), 1);
    assert.equal(added.mock.callCount(), 1);
    assert.deepEqual(
      removed.mock.calls.map((call) => call.arguments),
      added.mock.calls.map((call) => call.arguments)
    );
  });

  test('are not measured after the board has gone', async () => {
    const { view, measured } = open(() => 0);
    const calls = measured.length;
    view.unmount();
    await settle();
    assert.equal(measured.length, calls);
  });
});

describe('the board stage', () => {
  const board = parseFEN('8/8/8/8/8/8/8/K6k w - - 0 1');
  type Props = ComponentProps<typeof EditorBoardStage>;

  function open(props: Partial<Props>) {
    render(
      h(EditorBoardStage, {
        board,
        pieceImages: {},
        lightSquare: '#ffffff',
        darkSquare: '#000000',
        flipped: false,
        animated: null,
        onAnimationDone: () => {},
        pending: false,
        arrows: undefined,
        interaction: {},
        ...props
      })
    );
    const stage = document.querySelector('.editorBoardContainer')!;
    return ['data-animating', 'aria-busy'].map((name) =>
      stage.getAttribute(name)
    );
  }

  test('says when it waits for a move', () => {
    assert.deepEqual(open({}), ['false', 'false']);
    assert.equal(document.querySelector('.editorMovePending'), null);
    cleanup();
    assert.deepEqual(open({ pending: true }), ['false', 'true']);
    assert.equal(
      document.querySelector('.editorMovePending')!.textContent,
      'Checking move…'
    );
  });

  test('animates only a move that has a motion', () => {
    const move = { text: 'Ka2', board };
    assert.deepEqual(open({ animated: { id: 1, move } }), ['false', 'false']);
    cleanup();
    const animation = { before: board, motions: [] };
    assert.deepEqual(
      open({ animated: { id: 1, move: { ...move, animation } } }),
      ['true', 'false']
    );
  });
});

describe('the side panel', () => {
  type Props = ComponentProps<typeof EditorSidePanel>;
  const text = (value: string): ReactNode => h('p', null, value);
  const Palette = () => h('p', { id: 'fairy' }, 'Fairy');
  const analysisProps = {
    rulesEnabled: false,
    onRulesChange: () => {},
    closing: false,
    active: false,
    history: {
      tree: createAnalysisTree(snapshot('8/8/8/8/8/8/8/K6k w - - 0 1'))
    }
  } as unknown as Props['analysisProps'];

  const open = (props: Partial<Props> = {}) =>
    render(
      h(EditorSidePanel, {
        variant: 'standard',
        fairyPalette: undefined,
        commandBar: text('Commands'),
        databaseSearch: text('Databases'),
        analysisOpen: false,
        analysisMounted: false,
        analysisProps,
        previousMove: undefined,
        pieceStyle: 'cburnett',
        pieceImages: {},
        pieceError: null,
        selectedPiece: null,
        onKeyboardPick: () => {},
        onSelectPiece: () => {},
        boardTools: text('Tools'),
        positionDetails: text('Details'),
        ...props
      })
    ).container;
  const status = () => screen.queryByRole('status')?.textContent ?? null;

  test('shows a palette of its kind and why pieces are missing', () => {
    open();
    assert.equal(document.querySelectorAll('.editorPaletteTitle').length, 1);
    assert.equal(document.querySelectorAll('.editorPieceError').length, 0);
    cleanup();
    open({
      variant: 'fairy',
      fairyPalette: Palette,
      pieceError: 'Some pieces failed'
    });
    assert.equal(document.querySelectorAll('.editorPaletteTitle').length, 0);
    assert.equal(document.querySelectorAll('#fairy').length, 1);
    assert.equal(
      document.querySelector('.editorPieceError')!.textContent,
      'Some pieces failed. Reload to try again.'
    );
  });

  test('is fitted to its height', () => {
    const original = getComputedStyle;
    stubProperty(globalThis, 'getComputedStyle', ((element: Element) =>
      Object.assign(Object.create(original(element)) as object, {
        minHeight: '100px'
      })) as never);
    stubProperty(HTMLElement.prototype, 'scrollHeight', 80);
    const container = open();
    const panel = container.querySelector('.editorPanel') as unknown;
    assert.equal(
      (panel as HTMLElement).style.getPropertyValue('--panel-fit'),
      '0px'
    );
  });

  test('announces the analysis only when it was opened', () => {
    open();
    assert.equal(status(), null);
    cleanup();
    open({ analysisMounted: true });
    assert.equal(status(), null);
    assert.equal(document.querySelectorAll('.editorPalette').length, 1);
    cleanup();
    open({ analysisOpen: true });
    assert.equal(status(), 'Loading analysis…');
    assert.equal(document.querySelectorAll('.editorPalette').length, 0);
    cleanup();
  });
});

describe('the database panel', () => {
  test('explains why it cannot be used', () => {
    const open = (disabled: boolean) => {
      render(
        h(DatabaseSearchPanel, {
          standardProviders: null,
          disabled,
          onOpenManualProvider: () => {}
        })
      );
      const set = document.querySelector('fieldset')!;
      const found = [set.getAttribute('title'), set.disabled];
      cleanup();
      return found;
    };
    assert.deepEqual(open(false), [null, false]);
    assert.deepEqual(open(true), [
      'These database searches require standard chess positions.',
      true
    ]);
  });
});
