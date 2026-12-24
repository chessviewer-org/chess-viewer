import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { HATCH_DIVISIONS, hatchLineWidth, pieceHaloRadius } from 'problemist';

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
const use = (key: string, x: number, y: number) =>
  `<use href="#cv-p-${key}" xlink:href="#cv-p-${key}" transform="translate(${x} ${y}) scale(2.222222)"/>`;
const symbol = (key: string, id: string) =>
  `<g id="cv-p-${key}"><path id="cv-p-${key}-${id}" d="M0 0h45"/></g>`;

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
      use('wK', 4, 4),
      use('bK', 4, 704),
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
    assert.match(lines[2]!, /^<path id="cv-hatch" d="[^"]+" fill="dark"\/>$/);
    assert.equal(
      lines[3],
      `<filter id="cv-halo" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="${pieceHaloRadius(100)}" result="spread"/><feFlood flood-color="light"/><feComposite in2="spread" operator="in"/></filter>`
    );
    assert.deepEqual(
      lines.filter((line) => line.includes('#cv-p-')),
      [
        use('wK', 704, 704),
        `<g filter="url(#cv-halo)">${use('bK', 704, 4)}</g>`,
        use('bK', 704, 4)
      ]
    );
    const drawn = rects(lines);
    assert.equal(drawn.length, 1 + 64 + 1);
    assert.equal(
      lines.filter((line) => line.startsWith('<use href="#cv-hatch"')).length,
      32
    );
    assert.equal(
      lines.at(-2),
      '<rect x="2" y="2" width="804" height="804" fill="none" stroke="#000000" stroke-width="4"/>'
    );
    const first = lines.indexOf(rect(704, 704, 100, 100, 'light'));
    assert.deepEqual(lines.slice(first + 1, first + 3), [
      rect(604, 704, 100, 100, 'light'),
      '<use href="#cv-hatch" xlink:href="#cv-hatch" transform="translate(604 704)"/>'
    ]);
  });

  test('a tall piece with a shifted origin is centred on its square', async () => {
    for (const viewBox of ['-50 -60 200 400', '-50,-60, 200,400']) {
      const lines = await draw({
        pieceImages: {
          wK: readyImage(
            `data:image/svg+xml,${encodeURIComponent(`<svg viewBox="${viewBox}"><path d="M0 0h45"/></svg>`)}`
          ).element,
          bK: readyImage(ART('b')).element
        }
      });
      assert.equal(lines[2], '<g id="cv-p-wK"><path d="M0 0h45"/></g>');
      assert.equal(
        lines.find((line) => line.startsWith('<use ')),
        '<use href="#cv-p-wK" xlink:href="#cv-p-wK" transform="translate(41.5 19) scale(0.25)"/>'
      );
    }
  });

  test('hatching is one shape that stays inside its square', async () => {
    const [, d] = /id="cv-hatch" d="([^"]+)"/.exec(
      (await draw({ squarePattern: 'hatched' })).join('')
    )!;
    const lines = d!
      .split('Z')
      .filter(Boolean)
      .map((line) =>
        line
          .slice(1)
          .split('L')
          .map((point) => point.split(',').map(Number) as [number, number])
      );
    assert.equal(lines.length, HATCH_DIVISIONS * 2 + 1);
    const half = hatchLineWidth(100) / Math.SQRT2;
    for (const [index, line] of lines.entries()) {
      const middle = (index * 100) / HATCH_DIVISIONS;
      for (const [x, y] of line) {
        assert.ok(Math.min(x, y) >= 0 && Math.max(x, y) <= 100);
        assert.ok(Math.abs(x + y - middle) <= half + 0.001);
      }
    }
    assert.deepEqual(
      lines[HATCH_DIVISIONS]!.filter(([x, y]) => x + y === 100),
      [
        [100, 0],
        [0, 100]
      ]
    );
  });

  test('definitions inside a piece move out of the shape that is reused', async () => {
    const art = (body: string) =>
      readyImage(
        `data:image/svg+xml,${encodeURIComponent(`<svg viewBox="0 0 45 45" fill-rule="evenodd">${body}</svg>`)}`
      ).element;
    const lines = await draw({
      pieceImages: {
        wK: art(
          '<defs/><defs><mask id="m"><rect/></mask></defs><path mask="url(#m)"/>'
        ),
        bK: readyImage(ART('b')).element
      }
    });
    assert.equal(
      lines[2],
      '<mask id="cv-p-wK-m"><rect/></mask><g id="cv-p-wK"><g fill-rule="evenodd"><path mask="url(#cv-p-wK-m)"/></g></g>'
    );
  });

  test('a composition keeps its text and gets a caption under the board', async () => {
    const lines = await draw({ fen: POPEYE });
    assert.equal(
      lines.slice(1, 6).join('\n'),
      `<metadata id="cv-composition">${POPEYE.replaceAll('&', '&amp;')}</metadata>`
    );
    const start = lines.findIndex((line) => line.startsWith('<g font-family'));
    const size = Number(/font-size="([\d.]+)"/.exec(lines[start]!)![1]);
    assert.equal(size, 26);
    const caption = lines.slice(start, -1);
    const font = 'font-family="Arial,sans-serif" font-size="26"';
    const texts = [
      `<text x="4" y="${808 + 20 + 26}">A &amp; B</text>`,
      `<text x="4" y="${808 + 20 + 26 + 26 * 1.35}">#2 (1+1)</text>`
    ];
    assert.deepEqual(caption, [
      `<g ${font} fill="white" stroke="white" stroke-width="${26 / 7}" stroke-linejoin="round" aria-hidden="true">`,
      ...texts,
      '</g>',
      `<g ${font} fill="black">`,
      ...texts,
      '</g>'
    ]);
    const [, height] = /viewBox="0 0 808 ([\d.]+)"/.exec(lines[0]!)!;
    assert.ok(Number(height) > 808 + 20 + 26 + 26 * 1.35);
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
