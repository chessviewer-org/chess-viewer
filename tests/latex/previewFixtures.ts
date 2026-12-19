import assert from 'node:assert/strict';

import { pieceSetGlyphs } from '@tests/support/previewGlyphs';

import './latexFixtures';

export function decoded(image: string | null): string {
  assert.ok(image);
  return decodeURIComponent(image.slice(image.indexOf(',') + 1));
}

export const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

export const OPTIONS = { size: 240, showAnnotations: true };

export const GLYPHS = pieceSetGlyphs('cburnett');
