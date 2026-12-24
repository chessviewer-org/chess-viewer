import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { useState } from 'react';

import { flushPendingWrites } from '@/lib/platform/pendingWrites';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { useBoardSettings } from '@/views/advancedFen/hooks/useBoardSettings';
import type { AdvancedFENInitialProps } from '@/views/advancedFen/types';
import { withDefaults } from '@/views/advancedFen/utils/advancedExportHelpers';

import { resetBrowser } from '@tests/support/appHarness';
import { actSync, renderHookWithin } from '@tests/support/dom';

const FIRST = '8/8/8/8/8/8/4k3/4K2R w K - 0 1';
const SECOND = '8/8/8/8/8/8/8/K6k w - - 0 1';
const FENS = [FIRST, SECOND];

beforeEach(resetBrowser);

function useSettings(first: string, props: AdvancedFENInitialProps) {
  const [fen, show] = useState(first);
  return { ...useBoardSettings(props, fen, FENS, FENS), show };
}
const mount = (fen: string, props: AdvancedFENInitialProps = {}) =>
  renderHookWithin(BoardAppearanceProvider, () => useSettings(fen, props));
const saved = () => {
  flushPendingWrites();
  return JSON.parse(
    localStorage.getItem('advanced-fen-position-settings') ?? '{}'
  ) as Record<string, { lightSquare: string; darkSquare: string }>;
};

describe('the settings of the batch export', () => {
  test('the usual file name of the editor counts as no name', () => {
    const name = (fileName?: string) => {
      const h = mount('', fileName === undefined ? {} : { fileName });
      const { fileNamesInput } = h.current;
      h.unmount();
      return fileNamesInput;
    };
    assert.deepEqual(
      [name(), name('chess-board'), name('Mates')],
      ['', '', 'Mates']
    );
  });

  test('nothing is saved while there is no position', () => {
    const h = mount('');
    actSync(() => h.current.actions.setShowThinFrame(true));
    assert.deepEqual(saved(), {});
    h.unmount();
  });

  test('both colours of a theme follow their own position', () => {
    const h = mount(FIRST);
    const colours = () => [
      h.current.state.theme.lightSquare,
      h.current.state.theme.darkSquare
    ];
    actSync(() =>
      h.current.actions.handleApplyPresetTheme('#dee3e6', '#8ca2ad')
    );
    assert.deepEqual(colours(), ['#dee3e6', '#8ca2ad']);
    actSync(() => h.current.show(SECOND));
    assert.deepEqual(colours(), ['#f0d9b5', '#b58863']);
    actSync(() => h.current.show(FIRST));
    assert.deepEqual(colours(), ['#dee3e6', '#8ca2ad']);
    assert.deepEqual(
      Object.entries(saved()).map(([fen, { lightSquare, darkSquare }]) => [
        fen,
        lightSquare,
        darkSquare
      ]),
      [
        [FIRST, '#dee3e6', '#8ca2ad'],
        [SECOND, '#f0d9b5', '#b58863']
      ]
    );
    h.unmount();
  });

  test('a change made for one position ends the shared settings', () => {
    const h = mount(FIRST);
    const { actions } = h.current;
    const ends = (change: () => void) => {
      actSync(() => actions.setIsChained(true));
      assert.equal(h.current.isChained, true);
      actSync(change);
      return !h.current.isChained;
    };
    assert.deepEqual(
      [
        ends(() => actions.setShowCoordsLocal(false)),
        ends(() => actions.setShowThinFrame(true)),
        ends(() => actions.setExportQuality(4)),
        ends(() => actions.setPieceStyle('merida')),
        ends(() => actions.updateFileNames('Mate')),
        ends(() => actions.toggleFormat('svg')),
        ends(() => actions.selectBoardSizePreset(6)),
        ends(() => actions.updateCustomBoardSize('5')),
        ends(() => actions.handleApplyPresetTheme('#ffffff', '#000000'))
      ],
      [false, false, true, true, true, true, true, true, true]
    );
    h.unmount();
  });

  test('the last format stays and a size must be a number', () => {
    const h = mount(FIRST);
    const { actions } = h.current;
    const size = (text: string) => {
      actSync(() => actions.updateCustomBoardSize(text));
      const { boardSizePreset, customBoardSizeInput } = h.current.state;
      return [
        boardSizePreset,
        customBoardSizeInput,
        h.current.exportConfig.boardSize
      ];
    };
    actSync(() => actions.toggleFormat('jpeg'));
    assert.deepEqual(h.current.selectedFormats, ['png']);
    actSync(() => actions.toggleFormat('png'));
    assert.deepEqual(h.current.selectedFormats, ['png']);
    assert.deepEqual(size('5.5'), ['custom', '5.5', 5.5]);
    assert.deepEqual(size('5x'), ['custom', '5.5', 5.5]);
    assert.deepEqual(size('.'), ['custom', '.', 5.5]);
    assert.deepEqual(size('20'), ['custom', '20', 8]);
    actSync(() => actions.selectBoardSizePreset('custom'));
    assert.equal(h.current.state.customBoardSizeInput, '20');
    actSync(() => actions.selectBoardSizePreset(6));
    assert.equal(h.current.state.customBoardSizeInput, '6');
    assert.equal(h.current.exportConfig.boardSize, 6);
    h.unmount();
  });
});

test('a position without settings is drawn in the usual look', () => {
  assert.deepEqual(withDefaults({}, {}), {
    pieceStyle: 'cburnett',
    boardSize: 8,
    exportQuality: 2,
    showCoords: true,
    showCoordinateBorder: true,
    showThinFrame: false,
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    isFlipped: false
  });
});
