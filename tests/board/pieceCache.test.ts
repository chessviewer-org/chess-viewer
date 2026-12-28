import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';

import {
  getCachedPieceStyle,
  getDisplayablePieceStyle,
  loadExportPieces,
  preloadPieceStyle
} from '@/lib/pieces/pieceLoader';
import { inlinePieceSources } from '@/lib/pieces/pieceSources';
import { fetchPieceSvgText } from '@/lib/pieces/pieceSvg';
import { getSVGBlob } from '@/modules/export/render/svgExporter';

import {
  captureConsole,
  deferred,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

describe('piece image cache', () => {
  const VECTOR =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M0 0h45v45H0z"/></svg>';

  beforeEach(() => {
    stubGlobal('fetch', async () => new Response(VECTOR));
    stubGlobal('location', { href: 'https://pieces.test/' });
  });

  afterEach(restoreStubs);

  function images(failFirstDecode = false) {
    const created: FakeImage[] = [];
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      complete = false;
      naturalWidth = 0;
      naturalHeight = 0;
      private source = '';
      get src() {
        return this.source;
      }
      set src(value: string) {
        this.source = value;
        queueMicrotask(() => {
          if (failFirstDecode) {
            failFirstDecode = false;
            this.onerror?.();
          } else {
            this.complete = true;
            this.naturalWidth = this.naturalHeight = 45;
            this.onload?.();
          }
        });
      }
      constructor() {
        created.push(this);
      }
    }
    stubGlobal('Image', FakeImage);
    return created;
  }

  test('concurrent loaders share one image per source and publish only decoded images', async () => {
    const created = images();
    const pieces = { wK: '', bK: '' };
    const first = preloadPieceStyle('shared-test', pieces);
    const second = preloadPieceStyle('shared-test', pieces);
    assert.equal(created.length, 2);
    assert.deepEqual(getCachedPieceStyle('shared-test', pieces), {});
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a['wK'], b['wK']);
    assert.equal(a['bK'], b['bK']);
    assert.equal(getCachedPieceStyle('shared-test', pieces)?.['wK'], a['wK']);
    await preloadPieceStyle('shared-test', pieces);
    assert.equal(created.length, 2);
  });

  test('cancelling a consumer does not cancel shared artwork for another consumer', async () => {
    const created = images();
    const controller = new AbortController();
    const cancelled = preloadPieceStyle(
      'cancel-test',
      { wQ: '' },
      controller.signal
    );
    const active = preloadPieceStyle('cancel-test', { wQ: '' });
    controller.abort();
    assert.deepEqual(await cancelled, {});
    assert.ok((await active)['wQ']);
    const alreadyAborted = await preloadPieceStyle(
      'unused-test',
      { wK: '' },
      controller.signal
    );
    assert.deepEqual(alreadyAborted, {});
    assert.equal(created.length, 1);
  });

  test('failed artwork is retryable rather than permanently cached', async (context) => {
    const logged = captureConsole(context, 'error');
    const created = images(true);
    const first = preloadPieceStyle('retry-test', { wP: '' });
    assert.deepEqual(await first, {});
    assert.deepEqual(getCachedPieceStyle('retry-test', { wP: '' }), {});
    const retry = preloadPieceStyle('retry-test', { wP: '' });
    assert.equal(created.length, 2);
    assert.ok((await retry)['wP']);
    assert.deepEqual(logged(), [
      'Failed to load piece image: wP for style retry-test'
    ]);
  });

  test('style-independent named letters share their decoded image across sets', async () => {
    const created = images();
    const first = preloadPieceStyle('letters-a', { 'w@WR': '' });
    const second = preloadPieceStyle('letters-b', { 'w@WR': '' });
    assert.equal(created.length, 1);
    assert.equal((await first)['w@WR'], (await second)['w@WR']);
  });

  test('piece readiness includes fetching and retaining the original SVG', async (context) => {
    const created = images();
    const request = deferred<Response>();
    const fetch = context.mock.method(
      globalThis,
      'fetch',
      () => request.promise
    );
    const pending = preloadPieceStyle('source-ready-test', { wK: '' });
    const firstImage = created[0];
    assert.ok(firstImage);
    assert.equal(firstImage.src, '');
    assert.deepEqual(getCachedPieceStyle('source-ready-test', { wK: '' }), {});
    request.resolve(new Response(VECTOR));
    const loaded = await pending;
    const king = loaded['wK'];
    assert.ok(king);
    assert.equal(fetch.mock.calls.length, 1);
    assert.equal(
      king.src,
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VECTOR)}`
    );
    assert.equal(await fetchPieceSvgText(king.src), VECTOR);
    assert.equal(fetch.mock.calls.length, 1);
  });

  test('loaded pieces export offline even after their network text cache is evicted', async (context) => {
    images();
    const pieceImages = await preloadPieceStyle('offline-export-test', {
      wP: ''
    });
    for (let i = 0; i < 220; i++)
      await fetchPieceSvgText(`https://pieces.test/cache-fill-${i}.svg`);
    context.mock.method(globalThis, 'fetch', () =>
      assert.fail('loaded artwork must export without a network request')
    );
    const blob = await getSVGBlob({
      boardSize: 8,
      showCoords: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false,
      fen: '8/8/8/8/8/8/PP6/8 w - - 0 1',
      pieceImages
    });
    const svg = await blob.text();
    assert.equal(svg.match(/<g id="cv-p-/g)?.length, 1);
    assert.equal(svg.match(/<use /g)?.length, 2);
    assert.doesNotMatch(svg, /<image/);
  });

  test('additional markers export as distinct embedded vectors without fetching artwork', async (context) => {
    images();
    context.mock.method(globalThis, 'fetch', () =>
      assert.fail('diagram marker artwork must be available offline')
    );
    const pieceImages = await loadExportPieces('cburnett', {
      wA90: '',
      nD: ''
    });
    assert.deepEqual(Object.keys(pieceImages).sort(), ['nD', 'wA90']);
    const blob = await getSVGBlob({
      boardSize: 8,
      showCoords: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      flipped: false,
      fen: '*1A-D6/8/8/8/8/8/8/8 w - - 0 1',
      pieceImages
    });
    const svg = await blob.text();
    const pieces = [...svg.matchAll(/<g id="(cv-p-[^"]+)">(.*)<\/g>/g)];
    assert.equal(pieces.length, 2);
    const star = pieces.find((piece) => piece[2]!.includes('rotate(90'));
    const dame = pieces.find((piece) => piece[2]!.includes('<circle'));
    assert.ok(star && dame);
    assert.notEqual(star[1], dame[1]);
    assert.match(star[2]!, /<(?:path|polygon)/);
    assert.ok(dame[2]!.includes(`fill="url(#${dame[1]}-symbol-fill)"`));
    assert.ok(svg.includes(`<linearGradient id="${dame[1]}-symbol-fill"`));
    assert.deepEqual(
      [...svg.matchAll(/<use[^>]*href="#([^"]+)"/g)]
        .map((use) => use[1])
        .sort(),
      [star[1], dame[1]].sort()
    );
    assert.doesNotMatch(svg, /<image/);
  });

  test('invalid fetched artwork is not displayed or cached and can be retried', async (context) => {
    const logged = captureConsole(context, 'error');
    const created = images();
    const fetch = context.mock.method(
      globalThis,
      'fetch',
      async () => new Response('not an SVG')
    );
    assert.deepEqual(
      await preloadPieceStyle('invalid-source-test', { wQ: '' }),
      {}
    );
    const firstImage = created[0];
    assert.ok(firstImage);
    assert.equal(firstImage.src, '');
    assert.deepEqual(
      getCachedPieceStyle('invalid-source-test', { wQ: '' }),
      {}
    );
    fetch.mock.mockImplementation(async () => new Response(VECTOR));
    assert.ok(
      (await preloadPieceStyle('invalid-source-test', { wQ: '' }))['wQ']
    );
    assert.equal(fetch.mock.calls.length, 2);
    assert.deepEqual(logged(), [
      'Failed to load piece image: wQ for style invalid-source-test'
    ]);
  });

  test('inlined pieces are shown on the first render, before they decode', () => {
    images();
    const inline = `data:image/svg+xml,${encodeURIComponent(VECTOR)}`;
    inlinePieceSources([['/piece/inline-first-render/wK.svg', inline]]);
    const pieces = { wK: '', bK: '' };
    const shown = getDisplayablePieceStyle('inline-first-render', pieces);
    assert.deepEqual(Object.keys(shown), ['wK']);
    assert.equal(shown['wK']!.src, inline);
    assert.deepEqual(getCachedPieceStyle('inline-first-render', pieces), {});
  });

  test('export loading tries a piece again when the first round fails', async (context) => {
    const logged = captureConsole(context, 'error');
    images();
    let calls = 0;
    context.mock.method(globalThis, 'fetch', async () =>
      ++calls === 1 ? new Response('', { status: 404 }) : new Response(VECTOR)
    );
    const loaded = await loadExportPieces('export-second-round', { wR: '' });
    assert.ok(loaded['wR']);
    assert.equal(calls, 2);
    assert.deepEqual(logged(), [
      'Failed to load piece image: wR for style export-second-round'
    ]);
  });
});

describe('piece SVG downloads', () => {
  const VECTOR =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><path d="M0 0h45v45H0z"/></svg>';
  let counter = 0;
  const url = () => `https://pieces.test/download-${++counter}.svg`;

  function replies(
    context: TestContext,
    ...responses: Array<Response | Error>
  ) {
    return context.mock.method(globalThis, 'fetch', async () => {
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next ?? assert.fail('unexpected extra request');
    });
  }

  test('a server error is retried and the artwork is then cached', async (context) => {
    const fetch = replies(
      context,
      new Response('', { status: 503 }),
      new Response(VECTOR)
    );
    const src = url();
    const started = performance.now();
    assert.equal(await fetchPieceSvgText(src), VECTOR);
    assert.ok(performance.now() - started >= 245, 'waits before retrying');
    assert.equal(await fetchPieceSvgText(src), VECTOR);
    assert.equal(fetch.mock.calls.length, 2);
  });

  test('missing artwork is not retried', async (context) => {
    const fetch = replies(context, new Response('', { status: 404 }));
    assert.equal(await fetchPieceSvgText(url()), null);
    assert.equal(fetch.mock.calls.length, 1);
  });

  test('gives up with a warning after three failed attempts', async (context) => {
    const warnings = captureConsole(context, 'warn');
    const src = url();
    const fetch = replies(
      context,
      new Error('offline'),
      new Error('offline'),
      new Error('offline')
    );
    assert.equal(await fetchPieceSvgText(src), null);
    assert.equal(fetch.mock.calls.length, 3);
    assert.equal(warnings().length, 1);
    assert.match(
      warnings()[0]!,
      /SVG export: piece artwork could not be fetched:.*download-/
    );
  });

  test('text that is not usable artwork is returned but not cached', async (context) => {
    const fetch = replies(
      context,
      new Response('<html/>'),
      new Response('<html/>')
    );
    const src = url();
    assert.equal(await fetchPieceSvgText(src), '<html/>');
    assert.equal(await fetchPieceSvgText(src), '<html/>');
    assert.equal(fetch.mock.calls.length, 2);
  });

  test('refuses sources that are not web SVG files', async (context) => {
    const fetch = replies(context);
    for (const src of [
      '',
      'ftp://pieces.test/k.svg',
      'https://pieces.test/k.png',
      'data:image/svg+xml;base64,%%%'
    ])
      assert.equal(await fetchPieceSvgText(src), null, src);
    assert.equal(
      await fetchPieceSvgText(`data:image/svg+xml;base64,${btoa(VECTOR)}`),
      VECTOR
    );
    assert.equal(fetch.mock.calls.length, 0);
  });
});
