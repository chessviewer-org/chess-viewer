import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { fetchPieceSvgText } from '@/lib/pieces/pieceSvg';
import { escapeXmlAttr } from '@/modules/export/render/svgBoardGeometry';
import {
  generateBoardSVG,
  getSVGBlob
} from '@/modules/export/render/svgExporter';

import { captureConsole } from '@tests/support/globals';
import { serve, type TestServer } from '@tests/support/server';

describe('SVG metadata', () => {
  test('SVG metadata escapes XML controls without changing Unicode text', () => {
    assert.equal(
      escapeXmlAttr('A & B: "<şahmat>"'),
      'A &amp; B: &quot;&lt;şahmat&gt;&quot;'
    );
  });
});

describe('SVG piece fetching', () => {
  const FEN = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
  const INLINE_SVG = `data:image/svg+xml,${encodeURIComponent('<svg viewBox="0 0 45 45"><path d="M0 0h45v45H0z"/></svg>')}`;
  const requests = new Map<string, number>();
  let server: TestServer;

  before(async () => {
    const artwork = new Map(
      await Promise.all(
        ['wK.svg', 'bK.svg'].map(
          async (file) =>
            [
              file,
              await readFile(join(process.cwd(), 'public/piece/cburnett', file))
            ] as const
        )
      )
    );
    server = await serve((req, res) => {
      const path = req.url ?? '/';
      const count = (requests.get(path) ?? 0) + 1;
      requests.set(path, count);
      const [, mode, set, file] = path.split('/');
      const data = set === 'cburnett' ? artwork.get(file ?? '') : undefined;
      if (
        mode === 'unavailable' ||
        (mode === 'recover' && count <= 3) ||
        (mode === 'flaky' && count < 3)
      ) {
        res.writeHead(503).end();
      } else if (mode === 'invalid') {
        res
          .writeHead(200, { 'content-type': 'text/html' })
          .end('<html>Artwork unavailable</html>');
      } else if (mode === 'missing' || !data) {
        res.writeHead(404).end();
      } else {
        res.writeHead(200, { 'content-type': 'image/svg+xml' }).end(data);
      }
    });
  });

  after(() => server.close());

  const image = (src: string) =>
    ({
      complete: true,
      naturalWidth: 45,
      naturalHeight: 45,
      src,
      currentSrc: src
    }) as unknown as HTMLImageElement;

  const configFor = (pieceImages: Record<string, HTMLImageElement>) => ({
    boardSize: 8,
    showCoords: false,
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    flipped: false,
    fen: FEN,
    pieceImages,
    showCoordinateBorder: false,
    exportQuality: 4
  });

  const kingFrom = (src: string) =>
    configFor({ wK: image(src), bK: image(INLINE_SVG) });

  const unavailable = /Vector artwork is unavailable for wK/;

  test('retries a failing request and still embeds vector pieces', async () => {
    const svg = await generateBoardSVG(
      configFor({
        wK: image(`${server.url}/flaky/cburnett/wK.svg`),
        bK: image(`${server.url}/flaky/cburnett/bK.svg`)
      })
    );
    assert.equal(requests.get('/flaky/cburnett/wK.svg'), 3);
    assert.equal(requests.get('/flaky/cburnett/bK.svg'), 3);
    assert.equal(svg.match(/<g id="cv-p-/g)?.length, 2);
    assert.doesNotMatch(svg, /<image/);
  });

  test('does not retry when the artwork does not exist', async () => {
    assert.equal(
      await fetchPieceSvgText(`${server.url}/missing/cburnett/wQ.svg`),
      null
    );
    assert.equal(requests.get('/missing/cburnett/wQ.svg'), 1);
  });

  for (const [mode, count, warnings] of [
    ['unavailable', 3, 1],
    ['missing', 1, 0],
    ['invalid', 1, 0]
  ] as const) {
    test(`rejects SVG export instead of rasterizing ${mode} artwork`, async (context) => {
      const warned = captureConsole(context, 'warn');
      const url = `${server.url}/${mode}/cburnett/wK.svg`;
      await assert.rejects(getSVGBlob(kingFrom(url)), unavailable);
      assert.equal(requests.get(`/${mode}/cburnett/wK.svg`), count);
      assert.deepEqual(
        warned(),
        Array(warnings).fill(
          `SVG export: piece artwork could not be fetched: ${url}`
        )
      );
    });
  }

  test('an export can be retried successfully after the server recovers', async (context) => {
    const warned = captureConsole(context, 'warn');
    const config = kingFrom(`${server.url}/recover/cburnett/wK.svg`);
    await assert.rejects(getSVGBlob(config), unavailable);
    assert.equal(warned().length, 1);
    const blob = await getSVGBlob(config);
    const svg = await blob.text();
    assert.equal(blob.type, 'image/svg+xml;charset=utf-8');
    assert.equal(requests.get('/recover/cburnett/wK.svg'), 4);
    assert.equal(svg.match(/<g id="cv-p-/g)?.length, 2);
    assert.doesNotMatch(svg, /<image|data:image\//);
  });

  test('rejects raster sources instead of embedding them in an SVG file', async () => {
    await assert.rejects(
      getSVGBlob(kingFrom('data:image/png;base64,cG5n')),
      unavailable
    );
  });
});
