import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  calculateRenderSurfaceSize,
  estimateFileSizes,
  formatFileSize,
  getMaxCanvasSize
} from '@/lib/platform/imageOptimizer';
import {
  calculatePositionSurfaceSize,
  compositionCaptionLayout,
  PRINT_CAPTION_KEY
} from '@/lib/popeye/compositionCaption';

import {
  captureConsole,
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const PROBLEM = [
  'BeginProblem',
  'Author A. Name',
  'Pieces White Ka1',
  'Pieces Black Kh8',
  'Stipulation #2',
  'EndProblem'
].join('\n');

describe('image size on a phone', () => {
  beforeEach(() => {
    stubGlobal('navigator', { userAgent: 'Phone Chrome Safari' });
    stubGlobal('window', { innerWidth: 768, devicePixelRatio: 2 });
    stubGlobal('localStorage', memoryStorage());
  });
  afterEach(restoreStubs);

  test('a normal export keeps its print resolution', () => {
    assert.equal(getMaxCanvasSize(), 8192);
    assert.deepEqual(calculateRenderSurfaceSize(5, true, 2, true), {
      boardPixels: 1181,
      borderSize: 59,
      outline: 6,
      shouldShowFrame: true,
      frameThickness: 4,
      framePadding: 8,
      canvasWidth: 1260,
      canvasHeight: 1260,
      physicalWidthCm: (1260 / 600) * 2.54,
      physicalHeightCm: (1260 / 600) * 2.54,
      physicalBoardSizeCm: 5,
      effectiveDPI: 600,
      scaleFactor: 1
    });
  });

  test('a board too large for the canvas is made smaller and reported', (t) => {
    const warnings = captureConsole(t, 'warn');
    const surface = calculateRenderSurfaceSize(60, true, 4, true);
    assert.equal(surface.boardPixels + surface.borderSize, 8192);
    assert.deepEqual(
      [surface.effectiveDPI, surface.frameThickness, surface.framePadding],
      [337, 24, 48]
    );
    assert.equal(surface.scaleFactor, 8192 / 29146);
    assert.equal(
      warnings()[0],
      'Resolution reduced to 28.1% for browser compatibility'
    );
  });

  test('a caption shrinks everything by the same ratio', (t) => {
    captureConsole(t, 'warn');
    const base = calculateRenderSurfaceSize(60, true, 4, true);
    const caption = compositionCaptionLayout(PROBLEM, base.boardPixels);
    const ratio = 8192 / (base.canvasHeight + caption.height);
    const sized = calculatePositionSurfaceSize(60, true, 4, true, PROBLEM);
    const width = Math.round(base.canvasWidth * ratio);
    const dpi = base.effectiveDPI * ratio;
    assert.ok(ratio < 0.9);
    assert.deepEqual(sized, {
      ...base,
      boardPixels: base.boardPixels * ratio,
      borderSize: base.borderSize * ratio,
      outline: base.outline * ratio,
      frameThickness: base.frameThickness * ratio,
      framePadding: base.framePadding * ratio,
      canvasWidth: width,
      canvasHeight: 8192,
      boardCanvasHeight: base.canvasHeight * ratio,
      physicalWidthCm: (width / dpi) * 2.54,
      physicalHeightCm: (8192 / dpi) * 2.54,
      effectiveDPI: dpi,
      scaleFactor: base.scaleFactor * ratio,
      caption: {
        lines: ['A. Name', '#2 (1+1)'],
        height: caption.height * ratio,
        fontSize: caption.fontSize * ratio,
        lineHeight: caption.lineHeight * ratio,
        padding: caption.padding * ratio
      }
    });
  });

  test('the caption can be switched off and survives blocked storage', () => {
    const lines = () => compositionCaptionLayout(PROBLEM, 1000).lines.length;
    assert.equal(lines(), 2);
    localStorage.setItem(PRINT_CAPTION_KEY, 'false');
    assert.equal(lines(), 0);
    stubGlobal('localStorage', {
      getItem() {
        throw new Error('blocked');
      }
    });
    assert.equal(lines(), 2);
  });
});

describe('largest canvas of a device', () => {
  afterEach(restoreStubs);

  test('depends on the browser, the width and the pixel density', () => {
    const largest = (
      userAgent: string,
      innerWidth = 0,
      devicePixelRatio = 0
    ) => {
      stubGlobal('navigator', { userAgent });
      stubGlobal('window', { innerWidth, devicePixelRatio });
      return getMaxCanvasSize();
    };
    assert.deepEqual(
      [
        largest('Version/18 Safari/605', 390, 3),
        largest('Chrome/130 Safari/537', 768, 2),
        largest('Chrome/130 Safari/537', 769, 2),
        largest('Chrome/130 Safari/537', 768, 1.99),
        largest('Firefox/130', 1920, 1)
      ],
      [16_384, 8192, 32_767, 32_767, 32_767]
    );
    stubGlobal('window', undefined);
    assert.equal(getMaxCanvasSize(), 32_767);
  });

  test('an iPhone or iPad diagram with a caption fits the canvas area', () => {
    const area = (userAgent: string, maxTouchPoints: number) => {
      stubGlobal('navigator', { userAgent, maxTouchPoints });
      stubGlobal('window', { innerWidth: 390, devicePixelRatio: 3 });
      stubGlobal('localStorage', memoryStorage());
      const size = calculatePositionSurfaceSize(8, true, 4, true, PROBLEM);
      return size.canvasWidth * size.canvasHeight;
    };
    const mac = 'Macintosh; Intel Mac OS X 10_15_7 Version/18 Safari/605';
    const full = area(mac, 0);
    assert.ok(full > 4096 ** 2);
    for (const [userAgent, touches] of [
      ['iPhone; CPU iPhone OS 17_0 Version/17 Safari/604', 5],
      ['iPhone; CPU iPhone OS 17_0 CriOS/120 Safari/604', 5],
      ['iPad; CPU OS 12_0 Version/12 Safari/604', 5],
      [mac, 5]
    ] as const) {
      const limited = area(userAgent, touches);
      assert.ok(limited <= 4096 ** 2, userAgent);
      assert.ok(limited > 4080 ** 2, userAgent);
    }
    assert.equal(area('Android 14; Chrome/130 Safari/537', 5), full);
  });

  test('no frame and no coordinates take no room', () => {
    const { borderSize, frameThickness, framePadding } =
      calculateRenderSurfaceSize(5, false, 1);
    assert.deepEqual([borderSize, frameThickness, framePadding], [0, 0, 0]);
  });
});

describe('file size labels', () => {
  test('change unit at 1024', () => {
    assert.deepEqual(
      [0, 1023, 1024, 1_048_575, 1_048_576, 1_572_864, 2 ** 30].map(
        formatFileSize
      ),
      ['0 B', '1023 B', '1 KB', '1024 KB', '1.0 MB', '1.5 MB', '1024.0 MB']
    );
  });

  test('follow the side of the image', () => {
    assert.deepEqual(estimateFileSizes(4000, 1000), {
      png: '176 KB',
      jpeg: '107 KB',
      pngBytes: 180_000,
      jpegBytes: 110_000
    });
  });
});
