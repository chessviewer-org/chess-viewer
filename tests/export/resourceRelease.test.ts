import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { waitForPieceImage } from '@/lib/pieces/pieceArtwork';
import { ensurePieceResolution } from '@/lib/pieces/pieceResolution';
import { resetExportState } from '@/modules/export/delivery/exportState';
import { createUltraQualityCanvas } from '@/modules/export/render/canvasRenderer';
import { createRasterBlob } from '@/modules/export/render/exportRaster';
import { generateBoardSVG } from '@/modules/export/render/svgExporter';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

import {
  canvasRuntime,
  readyImage,
  renderConfig,
  resolutionRuntime,
  TestImage,
  VECTOR
} from './exportFixtures';

describe('export resources', () => {
  afterEach(() => {
    restoreStubs();
    resetExportState();
  });

  test('high resolution decoded-image cache is bounded by pixels, not only image count', async () => {
    const runtime = resolutionRuntime();
    let requests = 0;
    stubGlobal('fetch', async () => {
      requests++;
      return new Response(VECTOR);
    });
    const pieces = Array.from({ length: 5 }, (_, index) =>
      readyImage(`https://pieces.test/pixel-budget-${index}.svg`, 45)
    );
    for (const image of pieces)
      await ensurePieceResolution(image.element, 2048);
    assert.equal(runtime.created.length, 5);
    await ensurePieceResolution(pieces[0]!.element, 2048);
    assert.equal(runtime.created.length, 6, 'oldest 2048px image was evicted');
    assert.equal(
      requests,
      5,
      'small SVG text remains cached after pixel eviction'
    );
    assert.equal(runtime.revoked.length, 6);
  });

  test('inline SVG letter artwork can be upgraded without a network request', async () => {
    const runtime = resolutionRuntime();
    stubGlobal('fetch', () => assert.fail('inline SVG must not fetch'));
    const image = readyImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VECTOR)}`,
      45
    );
    const upgraded = await ensurePieceResolution(image.element, 512);
    assert.equal(upgraded.naturalWidth, 512);
    assert.equal(runtime.created.length, 1);
    assert.equal(runtime.revoked.length, 1);
  });

  test('dimension-only SVG artwork is rendered at the requested print resolution', async () => {
    const runtime = resolutionRuntime();
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="368" height="368"><path d="M0 0h368v368H0z"/></svg>';
    const image = readyImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      368
    );
    const upgraded = await ensurePieceResolution(image.element, 473);
    assert.equal(upgraded.naturalWidth, 473);
    assert.equal(upgraded.naturalHeight, 473);
    assert.equal(runtime.created.length, 1);
    assert.equal(runtime.revoked.length, 1);
    assert.equal(runtime.blobs.size, 0);
  });

  test('image waiting preserves owner handlers and cleans listeners after timeout or load', async () => {
    const image = new TestImage();
    const onload = () => {};
    image.onload = onload;
    const timedOut = waitForPieceImage(image.element, 1);
    assert.equal(image.listeners.size, 1);
    await timedOut;
    assert.equal(image.listeners.size, 0);
    assert.equal(image.onload, onload);
    const loaded = waitForPieceImage(image.element, 10000);
    image.dispatchEvent(new Event('load'));
    await loaded;
    assert.equal(image.listeners.size, 0);
    assert.equal(image.onload, onload);
  });

  test('canvas and SVG export ignore unused loading palette images and render only placed pieces', async () => {
    const canvases = canvasRuntime();
    const used = readyImage(`data:image/svg+xml,${encodeURIComponent(VECTOR)}`);
    const unused = new TestImage();
    let unusedTouched = false;
    Object.defineProperty(unused, 'complete', {
      get() {
        unusedTouched = true;
        throw new Error('unused palette artwork must not be inspected');
      }
    });
    const palette = Object.fromEntries(
      Array.from({ length: 206 }, (_, index) => [
        `unused-${index}`,
        unused.element
      ])
    );
    const config = renderConfig({ ...palette, wP: used.element });
    const canvas = await createUltraQualityCanvas(config);
    assert.equal(canvases.length, 1);
    assert.equal(canvases[0]!.drawings.length, 2);
    assert.ok(canvases[0]!.drawings.every((image) => image === used.element));
    assert.ok(canvas.width > 0);
    const svg = await generateBoardSVG(config);
    assert.equal((svg.match(/<g id="cv-p-/g) ?? []).length, 1);
    assert.equal((svg.match(/<use /g) ?? []).length, 2);
    assert.equal(unusedTouched, false);
  });

  test('JPEG renders once on an opaque white canvas; PNG keeps transparency', async () => {
    const canvases = canvasRuntime();
    const config = renderConfig({
      wP: readyImage('data:image/png,pawn').element
    });
    const jpeg = await createRasterBlob(config, 'jpeg');
    assert.equal(jpeg.type, 'image/jpeg');
    assert.equal(canvases.length, 1, 'no second full-size JPEG canvas');
    const [jpegCanvas] = canvases;
    assert.equal(jpegCanvas!.contextOptions?.alpha, false);
    const background = jpegCanvas!.fills[0]!;
    assert.equal(background.color, '#fff');
    assert.ok(background.width > 0 && background.height > 0);
    assert.ok(
      jpegCanvas!.fills.every((fill) => fill.operation === 'source-over'),
      'JPEG needs no full-size compositing pass'
    );
    assert.equal(
      jpegCanvas!.width,
      0,
      'backing pixels released after encoding'
    );
    assert.equal(jpegCanvas!.height, 0);
    const png = await createRasterBlob(config, 'png');
    assert.equal(png.type, 'image/png');
    assert.equal(canvases.length, 2);
    assert.equal(canvases[1]!.contextOptions?.alpha, true);
    assert.ok(
      canvases[1]!.fills.every((fill) => fill.color !== '#fff'),
      'PNG must not paint transparent margins white'
    );
  });
});
