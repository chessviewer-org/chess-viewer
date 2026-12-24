import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  cancelExport,
  resetExportState
} from '@/modules/export/delivery/exportState';
import { copyToClipboard } from '@/modules/export/render/canvasExporter';
import { createRasterBlob } from '@/modules/export/render/exportRaster';

import {
  assertCanvasesReleased,
  canvasCount,
  encodeWith,
  rasterConfig as config,
  resetCanvases
} from '@tests/support/canvasEncoder';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

const encodeAs = (type: string) => (done: (blob: Blob) => void) =>
  done(new Blob(['pixels'], { type }));

describe('raster encoding', () => {
  beforeEach(resetCanvases);
  afterEach(() => {
    restoreStubs();
    resetExportState();
  });

  test('each format uses its MIME type and quality', async () => {
    const requests: Array<[string, number]> = [];
    encodeWith((done, type, quality) => {
      requests.push([type, quality]);
      done(new Blob(['pixels'], { type }));
    });
    const progress: Array<[number, string | null | undefined]> = [];
    const png = await createRasterBlob(config, 'png', (value, label) =>
      progress.push([value, label])
    );
    const jpeg = await createRasterBlob(config, 'jpeg');
    assert.deepEqual([png.type, jpeg.type], ['image/png', 'image/jpeg']);
    assert.deepEqual(requests, [
      ['image/png', 1],
      ['image/jpeg', 0.92]
    ]);
    assert.deepEqual(progress, [[45, 'Canvas ready']]);
    assertCanvasesReleased();
  });

  test('an encoder without a result fails and releases the canvas', async () => {
    encodeWith((done) => done(null));
    await assert.rejects(createRasterBlob(config, 'png'), {
      message:
        'Canvas.toBlob returned null - browser may not support this feature'
    });
    assertCanvasesReleased();
  });

  test('an encoder that throws fails and releases the canvas', async () => {
    encodeWith(() => {
      throw new Error('tainted canvas');
    });
    await assert.rejects(createRasterBlob(config, 'png'), {
      message: 'tainted canvas'
    });
    assertCanvasesReleased();
  });

  test('cancelling before or during encoding stops the export', async () => {
    let encoded = 0;
    encodeWith((done) => {
      encoded++;
      cancelExport();
      done(new Blob(['late']));
    });
    await assert.rejects(createRasterBlob(config, 'png'), {
      message: 'Export cancelled'
    });
    assert.equal(encoded, 1);
    await assert.rejects(createRasterBlob(config, 'png'), {
      message: 'Export cancelled'
    });
    assert.equal(encoded, 1);
    assertCanvasesReleased();
  });
});

describe('copying the board image', () => {
  class TestClipboardItem {
    constructor(readonly items: Record<string, Blob>) {}
  }

  beforeEach(() => {
    resetCanvases();
    encodeWith(encodeAs('image/png'));
  });
  afterEach(() => {
    restoreStubs();
    resetExportState();
  });

  function stubClipboard(write: (items: TestClipboardItem[]) => Promise<void>) {
    stubGlobal('ClipboardItem', TestClipboardItem);
    stubProperty(navigator, 'clipboard', { write });
  }

  test('writes one PNG item', async () => {
    const written: TestClipboardItem[] = [];
    stubClipboard(async (items) => {
      written.push(...items);
    });
    assert.equal(await copyToClipboard(config), true);
    assert.deepEqual(
      written.map(({ items }) => Object.keys(items)),
      [['image/png']]
    );
    assert.equal(await written[0]!.items['image/png']!.text(), 'pixels');
  });

  test('explains a browser without image support', async () => {
    stubProperty(navigator, 'clipboard', {});
    await assert.rejects(copyToClipboard(config), {
      message: 'Copy failed: this browser cannot copy images to the clipboard'
    });
  });

  test('explains a blocked clipboard and keeps other errors', async () => {
    stubClipboard(() =>
      Promise.reject(new DOMException('denied', 'NotAllowedError'))
    );
    await assert.rejects(copyToClipboard(config), {
      message:
        'Copy failed: the browser blocked clipboard access, click the page and try again'
    });
    stubClipboard(() => Promise.reject(new Error('disk')));
    await assert.rejects(copyToClipboard(config), {
      message: 'Copy failed: disk'
    });
  });

  test('rejects an invalid position before drawing', async () => {
    await assert.rejects(copyToClipboard({ ...config, fen: 'garbage' }), {
      message:
        'Copy failed: Invalid board state or settings: Invalid FEN or Fairy FEN'
    });
    assert.equal(canvasCount(), 0);
  });
});
