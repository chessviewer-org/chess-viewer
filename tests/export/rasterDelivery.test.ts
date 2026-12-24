import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  cancelExport,
  exportState,
  pauseExport,
  resetExportState,
  resumeExport
} from '@/modules/export/delivery/exportState';
import {
  downloadJPEG,
  downloadPNG,
  getRasterBlob
} from '@/modules/export/render/canvasExporter';

import {
  assertCanvasesReleased,
  encodeWith,
  rasterConfig as config,
  resetCanvases
} from '@tests/support/canvasEncoder';
import { downloads } from '@tests/support/domEnvironment';
import { restoreStubs } from '@tests/support/globals';

const PNG_HEADER = Buffer.from(
  '89504e470d0a1a0a0000000d494844520000000100000001080200000090' +
    '7753de0000000049454e44ae426082',
  'hex'
);

const encodePng = (done: (blob: Blob) => void) =>
  done(new Blob([PNG_HEADER], { type: 'image/png' }));

describe('raster downloads', () => {
  beforeEach(() => {
    resetCanvases();
    downloads.length = 0;
  });
  afterEach(() => {
    restoreStubs();
    resetExportState();
  });

  test('a PNG is saved once with its resolution and reports its size', async () => {
    encodeWith(encodePng);
    const progress: unknown[][] = [];
    const size = await downloadPNG(config, 'diagram', (value, label) =>
      progress.push([value, label])
    );
    assert.deepEqual(
      downloads.map(({ name }) => name),
      ['diagram.png']
    );
    assert.equal(size, PNG_HEADER.length + 21);
    assert.deepEqual(progress[0], [5, 'Preparing']);
    assert.deepEqual(progress.slice(-2), [
      [85, 'Image encoded'],
      [100, 'Done']
    ]);
    assertCanvasesReleased();
  });

  test('the resolution written into the file matches the print size', async () => {
    encodeWith(encodePng);
    const bytes = Buffer.from(
      await (await getRasterBlob(config, 'png')).arrayBuffer()
    );
    const chunk = bytes.indexOf('pHYs');
    assert.ok(chunk > 0);
    const perMeter = bytes.readUInt32BE(chunk + 4);
    assert.equal(bytes.readUInt32BE(chunk + 8), perMeter);
    assert.equal(Math.round(perMeter * 0.0254), 300);
  });

  test('a JPEG uses the short extension', async () => {
    encodeWith((done) =>
      done(new Blob([Buffer.from('ffd8ffd9', 'hex')], { type: 'image/jpeg' }))
    );
    await downloadJPEG(config, 'diagram');
    assert.deepEqual(
      downloads.map(({ name }) => name),
      ['diagram.jpg']
    );
  });

  test('a failure names the format and keeps the cause', async () => {
    const cause = new Error('encoder crashed');
    encodeWith(() => {
      throw cause;
    });
    await assert.rejects(downloadJPEG(config, 'diagram'), (error: Error) => {
      assert.match(error.message, /^JPEG export failed: .*encoder crashed/);
      return true;
    });
    assert.deepEqual(downloads, []);
  });

  test('an impossible configuration stops before drawing', async () => {
    let drawn = 0;
    encodeWith(() => drawn++);
    await assert.rejects(downloadPNG({ ...config, fen: '' }, 'diagram'), {
      message:
        'PNG export failed: Invalid board state or settings: FEN is missing'
    });
    assert.equal(drawn, 0);
  });

  test('cancelling while encoding saves nothing and clears the request', async () => {
    encodeWith((done) => {
      cancelExport();
      encodePng(done);
    });
    await assert.rejects(downloadPNG(config, 'diagram'), {
      message: 'Export cancelled'
    });
    assert.deepEqual(downloads, []);
    assert.equal(exportState.cancelled, false);
  });

  test('cancelling before drawing never touches the encoder', async () => {
    let drawn = 0;
    encodeWith(() => drawn++);
    await assert.rejects(
      getRasterBlob(config, 'png', (value) => {
        if (value === 5) cancelExport();
      }),
      { message: 'Export cancelled' }
    );
    assert.equal(drawn, 0);
  });

  test('cancelling after the image is encoded discards it', async () => {
    encodeWith(encodePng);
    await assert.rejects(
      downloadPNG(config, 'diagram', (value) => {
        if (value === 85) cancelExport();
      }),
      { message: 'Export cancelled' }
    );
    assert.deepEqual(downloads, []);
  });

  test('an earlier cancelled export does not stop the next one', async () => {
    encodeWith(encodePng);
    cancelExport();
    await downloadPNG(config, 'diagram');
    assert.equal(downloads.length, 1);
  });

  test('a paused export waits until it is resumed', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    encodeWith(encodePng);
    const progress = { finished: false };
    pauseExport();
    const pending = getRasterBlob(config, 'png').then(() => {
      progress.finished = true;
    });
    const advance = async () => {
      t.mock.timers.tick(1000);
      await new Promise((resolve) => setImmediate(resolve));
    };
    for (let turn = 0; turn < 5; turn++) await advance();
    assert.equal(progress.finished, false);
    resumeExport();
    while (!progress.finished) await advance();
    await pending;
  });
});
