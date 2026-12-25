import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { ensurePieceResolution } from '@/lib/pieces/pieceResolution';
import { fetchPieceSvgText } from '@/lib/pieces/pieceSvg';
import { buildPieceVector } from '@/lib/pieces/pieceVector';

import { readyImage, resolutionRuntime } from '@tests/export/exportFixtures';
import {
  captureConsole,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const svg = (extra = '') =>
  `<svg viewBox="0 0 45 45"><path d="M0 0h45"/>${extra}</svg>`;
const flush = async () => {
  for (let turn = 0; turn < 20; turn++) await Promise.resolve();
};

describe('limits of the piece artwork caches', () => {
  let requested: string[] = [];
  let reply: () => Response = () => new Response(svg());

  beforeEach(() => {
    requested = [];
    reply = () => new Response(svg());
    stubGlobal('location', { href: 'https://pieces.test/' });
    stubGlobal('fetch', async (url: string) => {
      requested.push(new URL(url).pathname);
      return reply();
    });
  });
  afterEach(restoreStubs);

  const requestsFor = async (path: string) => {
    requested = [];
    await fetchPieceSvgText(path);
    return requested.length;
  };

  test('the last 216 vectors are remembered', async () => {
    for (let index = 0; index < 216; index++)
      await fetchPieceSvgText(`/count/${index}.svg`);
    assert.equal(await requestsFor('/count/0.svg'), 0);
    assert.equal(await requestsFor('/count/new.svg'), 1);
    assert.equal(await requestsFor('/count/1.svg'), 0);
    assert.equal(await requestsFor('/count/0.svg'), 1);
  });

  test('artwork of up to 1 MiB is remembered, larger or broken is not', async () => {
    const padded = (length: number) => svg(' '.repeat(length - svg().length));
    const limit = 1024 * 1024;
    for (const [name, text, again] of [
      ['full', padded(limit), 0],
      ['over', padded(limit + 1), 1],
      ['broken', '<html/>', 1]
    ] as const) {
      reply = () => new Response(text);
      assert.equal(await fetchPieceSvgText(`/size/${name}.svg`), text);
      assert.equal(await requestsFor(`/size/${name}.svg`), again, name);
    }
  });

  test('only vector artwork from the web is requested', async () => {
    for (const source of ['', '/a.png', 'ftp://pieces.test/a.svg', 'http://['])
      assert.equal(await fetchPieceSvgText(source), null, source);
    assert.deepEqual(requested, []);
    assert.equal(await requestsFor('/A.SVG'), 1);
    assert.equal(await requestsFor('/art?type=image/svg+xml'), 1);
  });

  test('a silent server is asked three times with growing patience', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const warned = captureConsole(t, 'warn');
    let asked = 0;
    let aborted = 0;
    stubGlobal('fetch', (_: string, { signal }: { signal: AbortSignal }) => {
      asked++;
      return new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => {
          aborted++;
          reject(new Error('aborted'));
        })
      );
    });
    const result = fetchPieceSvgText('/silent.svg');
    for (const [wait, pause] of [
      [3000, 250],
      [6000, 500],
      [12_000, 0]
    ] as const) {
      const before = [asked, aborted];
      t.mock.timers.tick(wait - 1);
      await flush();
      assert.deepEqual([asked, aborted], before);
      t.mock.timers.tick(1);
      await flush();
      assert.deepEqual([asked, aborted], [before[0], before[1]! + 1]);
      if (!pause) break;
      t.mock.timers.tick(pause - 1);
      await flush();
      assert.equal(asked, before[0]);
      t.mock.timers.tick(1);
      await flush();
      assert.equal(asked, before[0]! + 1);
    }
    assert.equal(await result, null);
    assert.deepEqual([asked, warned().length], [3, 1]);
  });

  test('a server error is asked again, a refusal is not', async (t) => {
    captureConsole(t, 'warn');
    t.mock.timers.enable({ apis: ['setTimeout'] });
    for (const [status, count] of [
      [499, 1],
      [500, 3]
    ] as const) {
      requested = [];
      reply = () => new Response('', { status });
      const result = fetchPieceSvgText(`/status/${status}.svg`);
      for (let turn = 0; turn < 4; turn++) {
        await flush();
        t.mock.timers.tick(500);
      }
      assert.equal(await result, null);
      assert.equal(requested.length, count);
    }
  });

  test('the last 48 sharp images are remembered', async () => {
    const { created } = resolutionRuntime();
    const small = readyImage('https://pieces.test/sharp.svg', 45).element;
    const sharpen = (size: number) => ensurePieceResolution(small, size);
    const first = await sharpen(100);
    for (let size = 101; size < 148; size++) await sharpen(size);
    assert.equal(await sharpen(100), first);
    assert.equal(created.length, 48);
    await sharpen(148);
    await sharpen(101);
    assert.equal(created.length, 49);
    assert.notEqual(await sharpen(100), first);
  });

  test('images above 16 million pixels are not remembered', async () => {
    const { created } = resolutionRuntime();
    const small = readyImage('https://pieces.test/huge.svg', 45).element;
    for (const size of [4096, 4096, 4097, 4097])
      await ensurePieceResolution(small, size);
    assert.equal(created.length, 3);
  });

  test('an image is sharpened when either side is too short', async () => {
    resolutionRuntime();
    const image = readyImage('https://pieces.test/sides.svg', 90);
    assert.equal(await ensurePieceResolution(image.element, 90), image.element);
    for (const side of ['naturalWidth', 'naturalHeight'] as const) {
      const short = readyImage('https://pieces.test/sides.svg', 90);
      short[side] = 89;
      const sharp = await ensurePieceResolution(short.element, 89.2);
      assert.deepEqual([sharp.naturalWidth, sharp.naturalHeight], [90, 90]);
    }
  });

  test('an image that cannot be made sharper is used as it is', async (t) => {
    const { created } = resolutionRuntime(true);
    const warnings = captureConsole(t, 'warn');
    const same = async (source: string, size = 200) => {
      const { element } = readyImage(source, 45);
      return (await ensurePieceResolution(element, size)) === element;
    };
    assert.equal(await same('blob:https://pieces.test/1'), true);
    assert.equal(await same(''), true);
    assert.equal(await same('https://pieces.test/any.svg', Infinity), true);
    assert.equal(await same('https://pieces.test/any.svg', Number.NaN), true);
    assert.deepEqual([requested, warnings()], [[], []]);
    assert.equal(created.length, 0);
    assert.equal(await same('https://pieces.test/broken.svg'), true);
    assert.deepEqual(warnings(), [
      'Export: failed to upgrade piece resolution: Error: Upgraded piece image failed to load'
    ]);
  });
});

describe('vector sizes', () => {
  test('sizes are rounded to two decimals and must be positive', () => {
    const viewBox = (width: string, height: string) =>
      buildPieceVector(`<svg width="${width}" height="${height}"><g/></svg>`)
        ?.viewBox;
    assert.equal(viewBox('10mm', '1CM'), '0 0 37.8 37.8');
    assert.equal(viewBox('1.234px', '2em'), '0 0 1.23 2');
    for (const bad of ['0', '.', '', '-4'])
      assert.deepEqual(
        [viewBox(bad, '5'), viewBox('5', bad)],
        [undefined, undefined],
        bad
      );
  });
});
