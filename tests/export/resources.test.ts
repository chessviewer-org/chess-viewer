import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { fetchPieceSvgText } from '@/lib/pieces/pieceSvg';
import {
  ensurePieceResolution,
  intrinsicPxOf,
  resizePieceSvg
} from '@/lib/pieces/pieceUtils';
import { resetExportState } from '@/modules/export/delivery/exportState';

import {
  deferred,
  restoreStubs,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';

import {
  readyImage,
  resolutionRuntime,
  TestImage,
  VECTOR
} from './exportFixtures';

describe('export resources', () => {
  afterEach(() => {
    restoreStubs();
    resetExportState();
  });

  test('concurrent high resolution exports fetch and decode each source once, then revoke its URL', async () => {
    const runtime = resolutionRuntime();
    let requests = 0;
    const pending = deferred<void>();
    stubGlobal('fetch', async () => {
      requests++;
      await pending.promise;
      return new Response(VECTOR);
    });
    const image = readyImage('https://pieces.test/shared-resolution.svg', 45);
    const first = ensurePieceResolution(image.element, 512);
    const second = ensurePieceResolution(image.element, 512);
    const source = fetchPieceSvgText(image.src);
    assert.equal(requests, 1);
    pending.resolve();
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a, b);
    assert.equal(await source, VECTOR);
    assert.equal(runtime.created.length, 1);
    assert.equal(a.naturalWidth, 512);
    assert.equal(runtime.revoked.length, 1);
    assert.equal(runtime.blobs.size, 0);
    assert.equal(runtime.created[0]!.onload, null);
    assert.equal(runtime.created[0]!.onerror, null);
    assert.equal(await ensurePieceResolution(image.element, 512), a);
    assert.equal(requests, 1);
    assert.equal(runtime.created.length, 1);
  });

  test('failed high resolution decoding revokes its URL and permits retry', async (context) => {
    context.mock.method(console, 'warn', () => {});
    const runtime = resolutionRuntime(true);
    let requests = 0;
    stubGlobal('fetch', async () => {
      requests++;
      return new Response(VECTOR);
    });
    const image = readyImage('https://pieces.test/retry-resolution.svg', 45);
    assert.equal(
      await ensurePieceResolution(image.element, 256),
      image.element
    );
    assert.equal(
      await ensurePieceResolution(image.element, 256),
      image.element
    );
    assert.equal(runtime.created.length, 2);
    assert.equal(runtime.revoked.length, 2);
    assert.equal(runtime.blobs.size, 0);
    assert.equal(
      requests,
      1,
      'the successful SVG response is reused for retry'
    );
  });

  test('images that are already sharp, unsized or not fetchable are used as they are', async () => {
    let requests = 0;
    stubGlobal('fetch', async () => {
      requests++;
      return new Response('', { status: 404 });
    });
    const sharp = readyImage('https://pieces.test/sharp.svg', 600);
    for (const target of [512, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])
      assert.equal(
        await ensurePieceResolution(sharp.element, target),
        sharp.element,
        String(target)
      );
    const blob = readyImage('blob:https://pieces.test/1', 45);
    assert.equal(await ensurePieceResolution(blob.element, 512), blob.element);
    const unsourced = readyImage('', 45);
    assert.equal(
      await ensurePieceResolution(unsourced.element, 512),
      unsourced.element
    );
    assert.equal(requests, 0);
    const missing = readyImage(
      'https://pieces.test/missing-resolution.svg',
      45
    );
    assert.equal(
      await ensurePieceResolution(missing.element, 512),
      missing.element
    );
    assert.equal(requests, 1);
  });

  test('resizing adds missing dimensions and leaves unreadable artwork alone', () => {
    assert.equal(
      resizePieceSvg('<svg viewBox="0 0 45 45"><path d="M0 0h45"/></svg>', 90),
      '<svg viewBox="0 0 45 45" width="90" height="90"><path d="M0 0h45"/></svg>'
    );
    assert.equal(resizePieceSvg('<svg><g/></svg>', 90), '<svg><g/></svg>');
    assert.equal(intrinsicPxOf('<svg width="20" height="30.5px">'), 31);
  });

  test('a stalled high resolution decode times out and releases its URL and handlers', async (context) => {
    context.mock.method(console, 'warn', () => {});
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const created: TestImage[] = [];
    const revoked: string[] = [];
    stubGlobal(
      'Image',
      class extends TestImage {
        constructor() {
          super();
          created.push(this);
        }
      }
    );
    stubProperty(URL, 'createObjectURL', () => 'blob:stalled-resolution');
    stubProperty(URL, 'revokeObjectURL', (url: string) => revoked.push(url));
    const image = readyImage(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(VECTOR)}`,
      45
    );
    const pending = ensurePieceResolution(image.element, 513);
    await Promise.resolve();
    assert.equal(created.length, 1);
    context.mock.timers.tick(10000);
    assert.equal(await pending, image.element);
    assert.deepEqual(revoked, ['blob:stalled-resolution']);
    assert.equal(created[0]!.onload, null);
    assert.equal(created[0]!.onerror, null);
  });
});
