import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { parseFEN } from '@/lib/chess/fenParser';
import { loadPieceVectors } from '@/modules/export/render/svgPieceVectors';

import { deferred, restoreStubs, stubGlobal } from '@tests/support/globals';

const VECTOR = (fill: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path fill="${fill}" d="M0 0h45v45H0z"/></svg>`;

const image = (src: string) =>
  ({
    complete: true,
    naturalWidth: 45,
    naturalHeight: 45,
    src,
    currentSrc: src
  }) as HTMLImageElement;

describe('piece vectors', () => {
  test('keep board order however the downloads finish', async () => {
    const slow = deferred<void>();
    stubGlobal('fetch', async (url: string) => {
      if (url.endsWith('bK.svg')) await slow.promise;
      return new Response(VECTOR(url.endsWith('bK.svg') ? '#000' : '#fff'));
    });
    try {
      const vectors = loadPieceVectors(
        parseFEN('k7/8/8/8/8/8/8/7K w - - 0 1'),
        {
          bK: image('https://pieces.test/order/bK.svg'),
          wK: image('https://pieces.test/order/wK.svg')
        }
      );
      setTimeout(() => slow.resolve(), 10);
      assert.deepEqual([...(await vectors).keys()], ['bK', 'wK']);
    } finally {
      restoreStubs();
    }
  });
});
