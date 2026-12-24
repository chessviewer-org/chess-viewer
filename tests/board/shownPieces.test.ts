import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createEmptyBoard } from 'problemist';
import { serializePosition, symbolCell } from 'problemist/fairy';

import { setBoardCell } from '@/lib/chess/boardUpdates';
import { getCachedPieceStyle } from '@/lib/pieces/pieceLoader';
import {
  type PieceImageRequest,
  requestedPieceMap
} from '@/lib/pieces/pieceRequest';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';

import { settle } from '@tests/support/appHarness';
import { actAsync, renderHook } from '@tests/support/dom';
import {
  captureConsole,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M0 0h9v9z"/></svg>';

let created: Picture[] = [];

class Picture {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = '';
  constructor() {
    created.push(this);
  }
}

const KINGS = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
const ALL = ['B', 'K', 'N', 'P', 'Q', 'R'];
const PIECES = [
  ...ALL.map((piece) => `b${piece}`),
  ...ALL.map((piece) => `w${piece}`)
];
const shown = (h: { current: ReturnType<typeof usePieceImages> }) => ({
  pieces: Object.keys(h.current.pieceImages).sort(),
  isLoading: h.current.isLoading,
  error: h.current.error
});
const answer = (event: 'onload' | 'onerror') =>
  actAsync(async () => {
    for (let round = 0; round < 6; round++) {
      for (const picture of created.splice(0)) picture[event]?.();
      await settle(5);
    }
  });

describe('the piece images of a board', () => {
  beforeEach(() => {
    created = [];
    stubGlobal('location', { href: 'https://test.local/' });
    stubGlobal('Image', Picture);
    stubGlobal('fetch', async () => new Response(SVG));
  });
  afterEach(restoreStubs);

  const mount = (style: string) =>
    renderHook(
      (props: { style: string; positions: string[] }) =>
        usePieceImages(props.style, { positions: props.positions }),
      { style, positions: [KINGS] }
    );

  test('are loading until they arrive and then stay the same object', async () => {
    const h = mount('merida');
    assert.deepEqual(shown(h), { pieces: [], isLoading: true, error: null });
    await actAsync(() => settle());
    await answer('onload');
    assert.deepEqual(shown(h), {
      pieces: PIECES,
      isLoading: false,
      error: null
    });
    const again = mount('merida');
    assert.equal(again.current.isLoading, false);
    assert.equal(created.length, 0);
    assert.equal(again.current.error, null);
    const { pieceImages } = again.current;
    again.rerender({
      style: 'merida',
      positions: ['4K3/8/8/8/8/8/8/4k3 w - - 0 1']
    });
    assert.equal(again.current.pieceImages, pieceImages);
    again.unmount();
    h.unmount();
  });

  test('that cannot be loaded are reported and counted', async (t) => {
    const warnings = captureConsole(t, 'warn');
    const errors = captureConsole(t, 'error');
    const h = mount('staunty');
    await actAsync(() => settle());
    await answer('onerror');
    assert.deepEqual(shown(h), {
      pieces: [],
      isLoading: false,
      error: 'Some piece images failed to load'
    });
    assert.deepEqual(warnings(), ['Missing 12 piece images for staunty']);
    assert.equal(errors().length, 12);
    h.unmount();
  });

  test('of a set that was left are not shown for the next one', async () => {
    const h = mount('california');
    await actAsync(() => settle());
    const left = created.splice(0);
    h.rerender({ style: 'cardinal', positions: [KINGS] });
    await actAsync(async () => {
      for (const picture of left) picture.onload?.();
      await settle();
    });
    assert.equal(h.current.isLoading, true);
    await answer('onload');
    assert.deepEqual(shown(h), {
      pieces: PIECES,
      isLoading: false,
      error: null
    });
    assert.equal(
      h.current.pieceImages['wK'],
      getCachedPieceStyle('cardinal', { wK: 'wK' })['wK']
    );
    h.unmount();
  });

  test('include every fairy piece of the position, the board and the palette', async () => {
    const neutral = symbolCell('n', 'K', 0);
    const board = setBoardCell(createEmptyBoard(), 0, 0, neutral);
    const requests: PieceImageRequest[] = [
      {
        positions: [
          KINGS,
          serializePosition(board, { fenMetadata: 'w - - 0 1' })
        ]
      },
      { board },
      { selectedPiece: neutral }
    ];
    for (const request of requests) {
      const expected = Object.keys(requestedPieceMap(request));
      assert.equal(expected.length, 13);
      const h = renderHook(() => usePieceImages('merida', request));
      await actAsync(() => settle());
      await answer('onload');
      assert.deepEqual(shown(h).pieces, expected);
      h.unmount();
    }
  });
});
