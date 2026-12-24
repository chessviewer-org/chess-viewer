import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';

import { generateBoardSVG } from '@/modules/export/render/svgExporter';

import {
  baseConfig,
  collectHrefRefs,
  collectIds,
  collectUrlRefs,
  countMatches,
  fakeImg,
  physicalCm,
  pieceCountInFen,
  pieceImagesFor,
  servePublicFiles,
  serverUrl,
  START_FEN
} from './exportFixtures';

describe('SVG vector pieces', () => {
  servePublicFiles();

  describe('generateBoardSVG end-to-end: cardinal (ID-heavy set)', () => {
    let svg = '';

    before(async () => {
      svg = await generateBoardSVG(baseConfig(pieceImagesFor('cardinal')));
    });

    test('zero <image> embeds even with gradient/filter pieces', () => {
      assert.equal(countMatches(svg, /<image\b/g), 0);
    });

    test('ids remain unique despite 8 pawns sharing gradient defs', () => {
      const ids = collectIds(svg);
      assert.equal(ids.length, 42);
      assert.equal(new Set(ids).size, ids.length, 'duplicate id across shapes');
    });

    test('all url(#...) gradient/filter references resolve', () => {
      const ids = new Set(collectIds(svg));
      const refs = collectUrlRefs(svg);
      assert.ok(refs.length > 0, 'cardinal must produce url(#...) references');
      for (const ref of refs) {
        assert.ok(ids.has(ref), `dangling url() reference: #${ref}`);
      }
    });

    test('gradient definitions are inlined', () => {
      assert.ok(svg.includes('<linearGradient'));
      assert.ok(svg.includes('<filter'));
    });
  });

  describe('generateBoardSVG end-to-end: icpieces (viewBox-less)', () => {
    let svg = '';

    before(async () => {
      svg = await generateBoardSVG(baseConfig(pieceImagesFor('icpieces')));
    });

    test('viewBox-less pieces are still inlined as vectors (synthesized viewBox)', () => {
      assert.equal(countMatches(svg, /<image\b/g), 0);
      assert.equal(countMatches(svg, /<g id="cv-p-/g), 12);
      assert.ok(svg.includes(`scale(${Number((100 / 368).toFixed(6))})`));
    });

    test('all references resolve and ids stay unique', () => {
      const ids = new Set(collectIds(svg));
      for (const ref of collectHrefRefs(svg)) {
        assert.ok(ids.has(ref), `dangling reference #${ref}`);
      }
      const allIds = collectIds(svg);
      assert.equal(new Set(allIds).size, allIds.length);
    });
  });

  describe('generateBoardSVG physical size across board sizes', () => {
    test('raster quality presets do not alter vector artwork or physical SVG size', async () => {
      const config = baseConfig(pieceImagesFor('cburnett'));
      const original = await generateBoardSVG({ ...config, exportQuality: 1 });
      for (const exportQuality of [2, 3, 4]) {
        assert.equal(
          await generateBoardSVG({ ...config, exportQuality }),
          original
        );
      }
    });
    test('4cm and 6cm boards scale with coords + outline', async () => {
      for (const [cm, expected] of [
        [4, physicalCm(4)],
        [6, physicalCm(6)]
      ] as const) {
        const out = await generateBoardSVG(
          baseConfig(pieceImagesFor('cburnett'), START_FEN, cm)
        );
        assert.ok(out.includes(`width="${expected}"`), `${cm}cm width`);
        assert.ok(out.includes(`height="${expected}"`), `${cm}cm height`);
      }
    });

    test('few-piece position: shape/use counts match FEN', async () => {
      const fen = '8/8/8/8/8/5K2/8/4k2R w - - 0 1';
      const out = await generateBoardSVG(
        baseConfig(pieceImagesFor('cburnett'), fen)
      );
      assert.equal(countMatches(out, /<use /g), pieceCountInFen(fen));
      assert.equal(countMatches(out, /<g id="cv-p-/g), 3);
    });

    test('a flipped board keeps every piece but changes their placement', async () => {
      const config = baseConfig(pieceImagesFor('cburnett'));
      const normal = await generateBoardSVG(config);
      const flipped = await generateBoardSVG({ ...config, flipped: true });
      assert.equal(countMatches(flipped, /<use /g), 32);
      assert.notEqual(flipped, normal);
    });
  });

  describe('fairy SVG export', () => {
    test('reports missing artwork instead of producing a diagram with missing pieces', async () => {
      await assert.rejects(
        generateBoardSVG(
          baseConfig(
            { wK: fakeImg(`${serverUrl()}/piece/cburnett/wK.svg`) },
            '-Q7/8/8/8/8/8/8/7K w - - 0 1'
          )
        ),
        /neutral queen artwork could not be loaded/
      );
    });
    test('preserves neutral and rotated artwork instead of replacing it with base pieces', async () => {
      const images = {
        nQ180: fakeImg(`${serverUrl()}/fairypiece/cburnett/nQ180.svg`),
        bN270: fakeImg(`${serverUrl()}/fairypiece/cburnett/bN270.svg`),
        wK: fakeImg(`${serverUrl()}/piece/cburnett/wK.svg`)
      };
      const out = await generateBoardSVG(
        baseConfig(images, '-*2Q7/1*3n6/8/8/8/8/8/7K w - - 0 1')
      );
      assert.equal(countMatches(out, /<use /g), 3);
      assert.equal(countMatches(out, /<g id="cv-p-/g), 3);
      assert.match(out, /rotate\(180 50 50\)/);
      assert.match(out, /rotate\(270 50 50\)/);
      assert.doesNotMatch(out, /<image|<clipPath|data:/);
      assert.equal(
        countMatches(out, /<g mask="url\(#cv-p-nQ180-(?:left|right)\)">/g),
        2
      );
      assert.equal(countMatches(out, /<defs\b/g), 1);
      const ids = collectIds(out);
      assert.equal(new Set(ids).size, ids.length);
      for (const ref of collectUrlRefs(out))
        assert.ok(ids.includes(ref), `unresolved ${ref}`);
    });
  });
});
