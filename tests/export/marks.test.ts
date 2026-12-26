import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { afterEach, describe, test } from 'node:test';
import { getSquareBounds } from 'problemist';

import {
  arrowOutline,
  type BoardMarks,
  BRUSHES
} from '@/modules/board/boardMarks';
import { createUltraQualityCanvas } from '@/modules/export/render/canvasRenderer';
import { drawMarks } from '@/modules/export/render/drawMarks';
import { BRUSH_COLORS } from '@/modules/export/render/markStyle';
import { boardGeometry } from '@/modules/export/render/svgBoardGeometry';
import { generateBoardSVG } from '@/modules/export/render/svgExporter';
import { marksSVG } from '@/modules/export/render/svgMarks';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

import {
  baseConfig,
  pieceImagesFor,
  readyImage,
  renderConfig,
  servePublicFiles
} from './exportFixtures';

type Step = [name: string, ...rest: unknown[]];

const MARKS: BoardMarks = {
  shapes: [
    { from: [6, 4], to: [4, 4], brush: 'green' },
    { from: [0, 0], to: [0, 0], brush: 'red' }
  ],
  highlights: [{ square: [1, 2], brush: 'yellow' }]
};
const PAINTED = new Set(['fill', 'stroke', 'fillRect']);

function recorder() {
  const steps: Step[] = [];
  const saved: Array<Record<string, unknown>> = [];
  const state: Record<string, unknown> = {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    measureText: () => ({ width: 1 })
  };
  const context = new Proxy(state, {
    get(target, key) {
      const name = String(key);
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        if (name === 'save') saved.push({ ...target });
        else if (name === 'restore') Object.assign(target, saved.pop());
        else if (PAINTED.has(name))
          steps.push([
            name,
            target[name === 'stroke' ? 'strokeStyle' : 'fillStyle'],
            target['globalAlpha'],
            ...(name === 'stroke' ? [target['lineWidth']] : args)
          ]);
        else steps.push([name, ...args]);
      };
    }
  });
  return {
    steps,
    state,
    context: context as unknown as CanvasRenderingContext2D
  };
}

describe('marks on the raster board', () => {
  afterEach(restoreStubs);

  for (const flipped of [false, true])
    test(`are painted in place when flipped is ${flipped}`, () => {
      const { context, steps, state } = recorder();
      drawMarks(context, { x: 100, y: 50, squarePx: 10 }, MARKS, flipped);
      const at = (col: number, row: number) =>
        flipped
          ? [100 + (8 - col) * 10, 50 + (8 - row) * 10]
          : [100 + col * 10, 50 + row * 10];
      const corner = flipped ? [150, 110] : [120, 60];
      assert.deepEqual(steps, [
        ['fillRect', '#e68f00', 0.5, ...corner, 10, 10],
        ['beginPath'],
        ...arrowOutline([6, 4], [4, 4], flipped).map(([col, row]) => [
          'lineTo',
          100 + col * 10,
          50 + row * 10
        ]),
        ['closePath'],
        ['fill', '#15781b', 0.8],
        ['beginPath'],
        ['arc', ...at(0.5, 0.5), 4.5, 0, Math.PI * 2],
        ['stroke', '#882020', 0.8, 0.07 * 10]
      ]);
      assert.equal(state['globalAlpha'], 1);
    });

  test('a highlight covers its square exactly when squares are uneven', () => {
    const { context, steps } = recorder();
    drawMarks(
      context,
      { x: 0, y: 0, squarePx: 2.4 },
      { shapes: [], highlights: MARKS.highlights },
      false
    );
    const { x, y, width, height } = getSquareBounds(1, 2, 2.4, 0, 0);
    assert.deepEqual(steps, [
      ['fillRect', '#e68f00', 0.5, x, y, width, height]
    ]);
  });

  test('lie over the pieces and under the coordinates, only when given', async () => {
    const draw = async (marks?: BoardMarks) => {
      const { context, steps } = recorder();
      stubGlobal('document', {
        createElement: () => ({ getContext: () => context })
      });
      await createUltraQualityCanvas({
        ...renderConfig({
          wP: readyImage('https://pieces.test/wP.svg').element
        }),
        showCoords: true,
        ...(marks && { marks })
      });
      return steps.map(([name]) => name);
    };
    const names = await draw(MARKS);
    const arrow = names.indexOf('fill');
    assert.ok(names.lastIndexOf('drawImage') < arrow);
    assert.ok(arrow < names.indexOf('fillText'));
    const plain = await draw();
    assert.equal(plain.includes('fill'), false);
    assert.equal(plain.includes('arc'), false);
  });
});

describe('marks in the SVG file', () => {
  servePublicFiles();

  test('use the same shapes, colours and places as the raster board', () => {
    const g = boardGeometry(true, true);
    const place = (col: number, row: number) =>
      [g.boardX + col * 100, g.boardY + row * 100].map((value) =>
        Number(value.toFixed(3))
      );
    const [x, y] = place(2, 1);
    const [cx, cy] = place(0.5, 0.5);
    const path = arrowOutline([6, 4], [4, 4], false)
      .map(([col, row]) => place(col, row).join(','))
      .join('L');
    assert.deepEqual(marksSVG(g, MARKS, false), [
      `<rect x="${x}" y="${y}" width="100" height="100" fill="#e68f00" opacity="0.5"/>`,
      `<path d="M${path}Z" fill="#15781b" opacity="0.8"/>`,
      `<circle cx="${cx}" cy="${cy}" r="45" fill="none" stroke="#882020" stroke-width="7" opacity="0.8"/>`
    ]);
    const slanted = marksSVG(
      g,
      {
        shapes: [{ from: [7, 0], to: [0, 1], brush: 'blue' }],
        highlights: []
      },
      false
    )[0]!;
    const longest = Math.max(
      ...[...slanted.matchAll(/\d\.(\d+)[,LZ]/g)].map(
        ([, digits]) => digits!.length
      )
    );
    assert.equal(longest, 3);
    const [flippedX, flippedY] = place(5, 6);
    assert.match(
      marksSVG(g, MARKS, true)[0]!,
      new RegExp(`^<rect x="${flippedX}" y="${flippedY}" `)
    );
  });

  test('add nothing but themselves, between the pieces and the coordinates', async () => {
    const config = baseConfig(pieceImagesFor('cburnett'));
    const plain = await generateBoardSVG(config);
    const marked = await generateBoardSVG({ ...config, marks: MARKS });
    const added = marksSVG(boardGeometry(true, false), MARKS, false).join('\n');
    assert.ok(marked.includes(`${added}\n`));
    assert.equal(marked.replace(`${added}\n`, ''), plain);
    assert.ok(marked.lastIndexOf('<use ') < marked.indexOf(added));
    assert.ok(marked.indexOf(added) < marked.indexOf('<text '));
  });
});

test('exported marks have the colours of the board on screen', async () => {
  const palette = await readFile('src/styles/abstracts/_palette.scss', 'utf8');
  assert.deepEqual(
    BRUSHES.map((brush) => BRUSH_COLORS[brush]),
    BRUSHES.map(
      (brush) => new RegExp(`'brush-${brush}': (#\\w+)`).exec(palette)?.[1]
    )
  );
});
