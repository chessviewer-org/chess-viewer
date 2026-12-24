import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  hatchPatternSVG,
  pieceHaloFilterSVG,
  pieceHaloRadius
} from 'problemist';

import {
  downloadSVG,
  generateBoardSVG
} from '@/modules/export/render/svgExporter';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

import { readyImage } from './exportFixtures';

const ART = (id: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg viewBox="0 0 45 45"><path id="${id}" d="M0 0h45"/></svg>`)}`;
const POPEYE =
  'BeginProblem\nAuthor A & B\nStipulation #2\nPieces White Ka1 Black Kh8\nEndProblem';

const draw = async (extra: object = {}) =>
  (
    await generateBoardSVG({
      boardSize: 8,
      showCoords: false,
      lightSquare: 'light',
      darkSquare: 'dark',
      flipped: false,
      fen: 'K7/8/8/8/8/8/8/k7 w - - 0 1',
      pieceImages: {
        wK: readyImage(ART('w')).element,
        bK: readyImage(ART('b')).element
      },
      exportQuality: 1,
      squarePattern: 'solid',
      ...extra
    })
  ).split('\n');

const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string
) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>`;
const rects = (lines: string[]) =>
  lines.filter((line) => line.startsWith('<rect'));
const squares = (x: number, y: number) =>
  Array.from({ length: 64 }, (_, index) => {
    const [row, col] = [Math.floor(index / 8), index % 8];
    return rect(
      x + col * 100,
      y + row * 100,
      100,
      100,
      (row + col) % 2 ? 'dark' : 'light'
    );
  });
const use = (key: string) =>
  `<use href="#cv-p-${key}" xlink:href="#cv-p-${key}" x="0" y="0" width="100" height="100"/>`;
const at = (x: number, y: number, content: string) =>
  `<svg x="${x}" y="${y}" width="100" height="100">${content}</svg>`;
const symbol = (key: string, id: string) =>
  `<symbol id="cv-p-${key}" viewBox="0 0 45 45"><path id="cv-p-${key}-${id}" d="M0 0h45"/></symbol>`;

describe('the exported SVG board', () => {
  test('a plain board is written exactly', async () => {
    assert.deepEqual(await draw(), [
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 808 808" width="8.08cm" height="8.08cm" role="img" aria-label="Chess Board Position"><title>Chess Board Position</title>',
      '<defs>',
      symbol('wK', 'w'),
      symbol('bK', 'b'),
      '</defs>',
      rect(0, 0, 808, 808, '#000000'),
      ...squares(4, 4),
      at(4, 4, use('wK')),
      at(4, 704, use('bK')),
      '</svg>'
    ]);
  });

  test('coordinates, border and frame surround the board', async () => {
    const lines = await draw({
      showCoords: true,
      showCoordinateBorder: true,
      showThinFrame: true
    });
    assert.match(
      lines[0]!,
      /viewBox="0 0 852 852" width="8.52cm" height="8.52cm"/
    );
    assert.deepEqual(rects(lines), [
      rect(2, 2, 40, 808, '#ffffff'),
      rect(2, 810, 848, 40, '#ffffff'),
      rect(0, 0, 852, 2, '#333333'),
      rect(0, 850, 852, 2, '#333333'),
      rect(0, 0, 2, 852, '#333333'),
      rect(850, 0, 2, 852, '#333333'),
      rect(42, 2, 808, 808, '#000000'),
      ...squares(46, 6)
    ]);
  });

  test('letters and numbers stand beside their squares and turn', async () => {
    const labels = async (flipped: boolean) =>
      (await draw({ showCoords: true, flipped }))
        .filter((line) => line.startsWith('<text'))
        .map((line) => {
          const [, x, y, text] = /x="([\d.]+)" y="([\d.]+)".*>(.)</.exec(line)!;
          assert.match(line, /font-size="29" font-weight="600" fill="#000000"/);
          return [Number(x), Number(Number(y).toFixed(2)), text];
        });
    const expected = (files: string, ranks: string) => [
      ...[...files].map((file, col) => [94 + col * 100, 840.15, file]),
      ...[...ranks].map((rank, row) => [20, 64.15 + row * 100, rank])
    ];
    assert.deepEqual(await labels(false), expected('abcdefgh', '87654321'));
    assert.deepEqual(await labels(true), expected('hgfedcba', '12345678'));
  });

  test('a turned hatched board marks dark squares and the pieces on them', async () => {
    const lines = await draw({ flipped: true, squarePattern: 'hatched' });
    assert.deepEqual(lines.slice(2, 4), [
      hatchPatternSVG('cv-hatch', 100, 4, 4, 'dark'),
      pieceHaloFilterSVG('cv-halo', pieceHaloRadius(100), 'light')
    ]);
    assert.deepEqual(
      lines.filter((line) => line.startsWith('<svg x=')),
      [
        at(704, 704, use('wK')),
        at(704, 4, `<g filter="url(#cv-halo)">${use('bK')}</g>`)
      ]
    );
    const drawn = rects(lines);
    assert.equal(drawn.length, 1 + 64 + 32);
    assert.deepEqual(drawn.slice(1, 4), [
      rect(704, 704, 100, 100, 'light'),
      rect(604, 704, 100, 100, 'light'),
      rect(604, 704, 100, 100, 'url(#cv-hatch)')
    ]);
  });

  test('a composition keeps its text and gets a caption under the board', async () => {
    const lines = await draw({ fen: POPEYE });
    assert.equal(
      lines.slice(1, 6).join('\n'),
      `<metadata id="cv-composition">${POPEYE.replaceAll('&', '&amp;')}</metadata>`
    );
    const start = lines.findIndex((line) => line.startsWith('<g font-family'));
    const size = Number(/font-size="([\d.]+)"/.exec(lines[start]!)![1]);
    const [, height] = /viewBox="0 0 808 ([\d.]+)"/.exec(lines[0]!)!;
    const texts = lines
      .slice(start + 1, -2)
      .map((line) => /^<text x="4" y="([\d.]+)">(.*)<\/text>$/.exec(line)!);
    assert.deepEqual(
      texts.map(([, , text]) => text),
      ['A &amp; B', '#2 (1+1)']
    );
    const [first, second] = texts.map(([, y]) => Number(y));
    assert.equal(size, 26);
    assert.equal(first, 808 + 20 + 26);
    assert.ok(Math.abs(second! - first - 26 * 1.35) < 1e-6);
    assert.ok(Number(height) > second!);
    assert.match(lines[start]!, new RegExp(`stroke-width="${size / 7}"`));
  });

  test('a download reports its steps and names its failure', async (t) => {
    const steps: unknown[][] = [];
    const report = (...step: unknown[]) => steps.push(step);
    const config = {
      boardSize: 8,
      showCoords: false,
      lightSquare: 'light',
      darkSquare: 'dark',
      flipped: false,
      fen: 'K7/8/8/8/8/8/8/8',
      pieceImages: { wK: readyImage(ART('w')).element }
    };
    t.mock.method(URL, 'createObjectURL', () => 'blob:svg');
    let clicked = '';
    const link = {
      download: '',
      click: () => (clicked = link.download),
      remove: () => {}
    };
    stubGlobal('document', {
      createElement: () => link,
      body: { appendChild: () => {} }
    });
    t.after(restoreStubs);
    await downloadSVG(config, 'board', report);
    assert.equal(clicked, 'board.svg');
    assert.deepEqual(steps, [
      [5, 'Preparing'],
      [80, 'SVG ready'],
      [100, 'Done']
    ]);
    for (const [broken, reason] of [
      [{ fen: '' }, 'FEN is missing'],
      [{ pieceImages: {} }, 'pieceImages is empty or missing']
    ] as const)
      await assert.rejects(downloadSVG({ ...config, ...broken }, 'board'), {
        message: `SVG export failed: ${reason}`
      });
  });
});
