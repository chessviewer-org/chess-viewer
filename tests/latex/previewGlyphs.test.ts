import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { usePreviewGlyphs } from '@/views/latex/hooks/usePreviewGlyphs';

import { resetBrowser, waitFor } from '@tests/support/appHarness';
import { actSync, renderHookWithin } from '@tests/support/dom';
import { pieceSetGlyphs } from '@tests/support/previewGlyphs';

beforeEach(resetBrowser);

const mount = () =>
  renderHookWithin(BoardAppearanceProvider, () => ({
    ...usePreviewGlyphs(),
    setPieceStyle: useBoardAppearance().setPieceStyle
  }));

test('the preview draws the chosen set of pieces and builds it once', async () => {
  const h = mount();
  assert.equal(h.current.glyphs, null);
  assert.deepEqual(h.current.sources.split(' ').slice(0, 2), [
    '/piece/cburnett/wK.svg',
    '/piece/cburnett/wQ.svg'
  ]);
  const first = await waitFor(() => h.current.glyphs, 'the first set');
  assert.deepEqual(first, pieceSetGlyphs('cburnett'));
  actSync(() => h.current.setPieceStyle('merida'));
  assert.notEqual(h.current.glyphs, first);
  const second = await waitFor(() => h.current.glyphs, 'the second set');
  assert.deepEqual(second, pieceSetGlyphs('merida'));
  assert.match(h.current.sources, /^\/piece\/merida\/wK\.svg /);
  h.unmount();
  const again = mount();
  assert.equal(again.current.glyphs, second);
  actSync(() => again.current.setPieceStyle('cburnett'));
  assert.equal(again.current.glyphs, first);
  again.unmount();
});
