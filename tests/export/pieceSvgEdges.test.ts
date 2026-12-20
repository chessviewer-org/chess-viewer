import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { intrinsicPxOf, resizePieceSvg } from '@/lib/pieces/pieceResolution';
import { buildPieceVector, fetchPieceSvgText } from '@/lib/pieces/pieceSvg';

import '@tests/support/domEnvironment';

const BODY = '<path d="M0 0h1v1z"/>';

describe('piece vectors from sized SVG roots', () => {
  test('every supported unit becomes a pixel viewBox', () => {
    const cases: [string, string][] = [
      ['1in', '0 0 96 96'],
      ['2.54cm', '0 0 96 96'],
      ['25.4mm', '0 0 96 96'],
      ['72pt', '0 0 96 96'],
      ['45', '0 0 45 45']
    ];
    for (const [size, viewBox] of cases)
      assert.equal(
        buildPieceVector(`<svg width="${size}" height="${size}">${BODY}</svg>`)
          ?.viewBox,
        viewBox
      );
  });

  test('a root without both sizes, a closing tag or a body is no vector', () => {
    assert.equal(buildPieceVector(`<svg width="45">${BODY}</svg>`), null);
    assert.equal(
      buildPieceVector(`<svg width="x" height="45">${BODY}</svg>`),
      null
    );
    assert.equal(buildPieceVector(`<svg viewBox="0 0 1 1">${BODY}`), null);
    assert.equal(buildPieceVector('<svg viewBox="0 0 1 1">  </svg>'), null);
  });
});

describe('intrinsic size and resizing', () => {
  test('the largest root dimension is converted to pixels', () => {
    assert.equal(intrinsicPxOf('<svg width="2.54cm" height="72pt">'), 96);
    assert.equal(intrinsicPxOf('<svg width="10mm" height="20">'), 38);
    assert.equal(intrinsicPxOf('<svg height="1.5.2">'), 2);
  });

  test('a sized root without a viewBox gets one before resizing', () => {
    assert.equal(
      resizePieceSvg(`<svg width="45pt" height="45pt">${BODY}</svg>`, 120),
      `<svg viewBox="0 0 60 60" width="120" height="120">${BODY}</svg>`
    );
  });

  test('an SVG whose viewBox cannot be derived is returned unchanged', () => {
    const svg = `<svg width="45">${BODY}</svg>`;
    assert.equal(resizePieceSvg(svg, 120), svg);
  });
});

describe('fetching piece SVG text', () => {
  test('data URLs are decoded without a request', async () => {
    const svg = `<svg viewBox="0 0 1 1">${BODY}</svg>`;
    assert.equal(
      await fetchPieceSvgText(
        `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
      ),
      svg
    );
    assert.equal(
      await fetchPieceSvgText(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
      ),
      svg
    );
    assert.equal(await fetchPieceSvgText('data:image/svg+xml,%E0%A4%A'), null);
    assert.equal(await fetchPieceSvgText('data:image/svg+xml;base64,@@'), null);
  });

  test('empty, unsafe and non-SVG sources are refused', async (t) => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => {
      throw new Error('no request expected');
    });
    for (const src of [
      '',
      'javascript:alert(1)//.svg',
      'ftp://example.com/piece.svg',
      'https://example.com/piece.png',
      'http://[::1'
    ])
      assert.equal(await fetchPieceSvgText(src), null, src);
    assert.equal(fetch.mock.callCount(), 0);
  });
});
