import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { before, describe, test } from 'node:test';

import { buildPieceVector, namespacePieceIds } from '@/lib/pieces/pieceVector';
import { generateBoardSVG } from '@/modules/export/render/svgExporter';

import {
  baseConfig,
  collectHrefRefs,
  collectIds,
  collectUrlRefs,
  countMatches,
  physicalCm,
  PIECE_DIR,
  PIECE_KEYS,
  pieceCountInFen,
  pieceImagesFor,
  servePublicFiles,
  START_FEN,
  SVG_TOTAL_PX
} from './exportFixtures';

describe('SVG vector pieces', () => {
  servePublicFiles();

  describe('buildPieceVector (real piece files)', () => {
    test('extracts viewBox and non-empty content for cburnett wK', async () => {
      const text = await readFile(
        join(PIECE_DIR, 'cburnett', 'wK.svg'),
        'utf8'
      );
      const vector = buildPieceVector(text);
      assert.ok(vector, 'vector must not be null');
      assert.equal(vector.viewBox, '0 0 45 45');
      assert.ok(vector.content.length > 100);
      assert.ok(vector.content.includes('<path'));
    });

    test('extracts viewBox for mm-based sets (merida)', async () => {
      const text = await readFile(join(PIECE_DIR, 'merida', 'wK.svg'), 'utf8');
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector.viewBox, '0 0 50 50');
    });

    test('extracts viewBox for pt-based sets (horsey)', async () => {
      const text = await readFile(join(PIECE_DIR, 'horsey', 'wK.svg'), 'utf8');
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector.viewBox, '0 0 400 400');
    });

    test('extracts negative-origin viewBox (california)', async () => {
      const text = await readFile(
        join(PIECE_DIR, 'california', 'wK.svg'),
        'utf8'
      );
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector.viewBox, '-50 -60 478.77 511.58');
    });

    test('synthesizes viewBox for viewBox-less sets (icpieces)', async () => {
      const text = await readFile(
        join(PIECE_DIR, 'icpieces', 'wK.svg'),
        'utf8'
      );
      assert.ok(!/viewBox/i.test(text.split('>')[0] ?? ''));
      const vector = buildPieceVector(text);
      assert.ok(vector, 'icpieces must get a synthesized viewBox');
      assert.equal(vector.viewBox, '0 0 368 368');
    });

    test('strips XML declaration and DOCTYPE', () => {
      const text =
        '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect/></svg>';
      const vector = buildPieceVector(text);
      assert.ok(vector);
      assert.equal(vector.content, '<rect/>');
      assert.ok(!vector.content.includes('<?xml'));
    });

    test('returns null for non-SVG text', () => {
      assert.equal(buildPieceVector('hello world'), null);
      assert.equal(buildPieceVector(''), null);
    });

    test('returns null for empty SVG body', () => {
      assert.equal(buildPieceVector('<svg viewBox="0 0 10 10"></svg>'), null);
    });

    test('returns null when neither viewBox nor dimensions exist', () => {
      assert.equal(buildPieceVector('<svg><rect/></svg>'), null);
    });
  });

  describe('namespacePieceIds', () => {
    test('prefixes id definitions, url() refs and href refs', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content:
          '<defs><linearGradient id="a"><stop/></linearGradient>' +
          '<filter id="b"><feGaussianBlur/></filter></defs>' +
          '<path fill="url(#a)" filter="url(#b)"/>' +
          '<use href="#a"/>'
      };
      const out = namespacePieceIds(vector, 'P-');
      assert.ok(out.includes('id="P-a"'));
      assert.ok(out.includes('id="P-b"'));
      assert.ok(out.includes('url(#P-a)'));
      assert.ok(out.includes('url(#P-b)'));
      assert.ok(out.includes('href="#P-a"'));
      assert.ok(!out.includes('id="a"'));
      assert.ok(!out.includes('url(#a)'));
    });

    test('does not corrupt attributes that merely end with "id"', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content: '<path grid="1" solid-color="#fff" id="x" xlink:href="#x"/>'
      };
      const out = namespacePieceIds(vector, 'P-');
      assert.ok(out.includes('grid="1"'));
      assert.ok(out.includes('solid-color="#fff"'));
      assert.ok(out.includes('id="P-x"'));
      assert.ok(out.includes('href="#P-x"'));
    });

    test('prefixes class names in attributes and selectors only', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content:
          '<style type="text/css">.a, .b-1{fill:url(x.png);opacity:.5}\n.a.c{r:1.5}</style>' +
          '<path class="a  b-1" data-class="a"/>'
      };
      assert.equal(
        namespacePieceIds(vector, 'P-'),
        '<style type="text/css">.P-a, .P-b-1{fill:url(x.png);opacity:.5}\n.P-a.P-c{r:1.5}</style>' +
          '<path class="P-a  P-b-1" data-class="a"/>'
      );
    });

    test('handles ids with digits, dashes and underscores', () => {
      const vector = {
        viewBox: '0 0 10 10',
        content: '<g id="grad-1_a"/><path fill="url(#grad-1_a)"/>'
      };
      const out = namespacePieceIds(vector, 'cv-p-wK-');
      assert.ok(out.includes('id="cv-p-wK-grad-1_a"'));
      assert.ok(out.includes('url(#cv-p-wK-grad-1_a)'));
    });
  });

  describe('piece sets that need care in one document', () => {
    test('no set needs features that desktop viewers lack', async () => {
      for (const set of ['california', 'cardinal', 'fantasy', 'pixel']) {
        const svg = await generateBoardSVG({
          ...baseConfig(pieceImagesFor(set)),
          squarePattern: 'hatched'
        });
        assert.equal(countMatches(svg, /<svg\b/g), 1, set);
        assert.equal(countMatches(svg, /<defs\b/g), 1, set);
        assert.doesNotMatch(svg, /<(?:symbol|pattern|image)\b/, set);
        assert.equal(countMatches(svg, /<g id="cv-p-\w+">/g), 12, set);
      }
    });

    test('kosal pieces keep their own colours', async () => {
      const svg = await generateBoardSVG(baseConfig(pieceImagesFor('kosal')));
      const rules = [...svg.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)];
      const names = rules.map(([, name]) => name!);
      assert.equal(new Set(names).size, names.length, 'a class is set twice');
      for (const key of ['wK', 'bR']) {
        const source = await readFile(
          join(PIECE_DIR, 'kosal', `${key}.svg`),
          'utf8'
        );
        const own = [...source.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)];
        assert.ok(own.length > 0, `${key} has no rules`);
        assert.deepEqual(
          rules
            .filter(([, name]) => name!.startsWith(`cv-p-${key}-`))
            .map(([, name, body]) => [name, body]),
          own.map(([, name, body]) => [`cv-p-${key}-${name}`, body])
        );
      }
      const used = [...svg.matchAll(/class="([^"]+)"/g)].flatMap(([, value]) =>
        value!.split(' ')
      );
      assert.ok(used.length > 0);
      assert.deepEqual(
        used.filter((name) => !name.startsWith('cv-p-')),
        []
      );
    });
  });

  describe('generateBoardSVG end-to-end: cburnett', () => {
    let svg = '';

    before(async () => {
      svg = await generateBoardSVG(baseConfig(pieceImagesFor('cburnett')));
    });

    test('output is a complete SVG document', () => {
      assert.ok(svg.startsWith('<svg'));
      assert.ok(svg.endsWith('</svg>'));
    });

    test('pieces are TRUE inline vectors — zero <image> raster embeds', () => {
      assert.equal(countMatches(svg, /<image\b/g), 0);
      assert.ok(!svg.includes('data:image/'), 'no data-URL images allowed');
      assert.ok(!svg.includes('base64'), 'no base64 payloads allowed');
    });

    test('12 piece shapes defined, 32 pieces placed via <use>', () => {
      assert.equal(countMatches(svg, /<g id="cv-p-/g), 12);
      assert.equal(countMatches(svg, /<use /g), pieceCountInFen(START_FEN));
      assert.equal(countMatches(svg, /<use /g), 32);
    });

    test('all shape ids follow cv-p-{key} scheme', () => {
      for (const key of PIECE_KEYS) {
        assert.ok(
          svg.includes(`<g id="cv-p-${key}"`),
          `missing shape for ${key}`
        );
      }
    });

    test('every href reference resolves to a defined shape', () => {
      const ids = new Set(collectIds(svg));
      for (const ref of collectHrefRefs(svg)) {
        assert.ok(ids.has(ref), `dangling href reference: #${ref}`);
      }
    });

    test('a plain board emits no url(#...) references', () => {
      assert.deepEqual(collectUrlRefs(svg), []);
    });

    test('every url(#...) reference of a hatched board resolves to a defined id', async () => {
      const hatched = await generateBoardSVG({
        ...baseConfig(pieceImagesFor('cburnett')),
        squarePattern: 'hatched'
      });
      const refs = collectUrlRefs(hatched);
      assert.ok(
        refs.length > 0,
        'a hatched board must reference its halo definition'
      );
      const ids = new Set(collectIds(hatched));
      assert.deepEqual(
        refs.filter((ref) => !ids.has(ref)),
        [],
        'dangling url() references'
      );
    });

    test('all ids in the document are unique', () => {
      const ids = collectIds(svg);
      assert.equal(new Set(ids).size, ids.length, 'duplicate id detected');
    });

    test('vector path data is preserved losslessly (every source d= attr present)', async () => {
      for (const key of PIECE_KEYS) {
        const text = await readFile(
          join(PIECE_DIR, 'cburnett', `${key}.svg`),
          'utf8'
        );
        const paths = [...text.matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]);
        assert.ok(paths.length > 0, `${key} has no paths?`);
        for (const d of paths) {
          assert.ok(svg.includes(`d="${d}"`), `path data lost for ${key}`);
        }
      }
    });

    test('physical print size keeps the 8cm board and adds coords + outline', () => {
      assert.ok(svg.includes(`width="${physicalCm(8)}"`));
      assert.ok(svg.includes(`height="${physicalCm(8)}"`));
      assert.ok(svg.includes(`viewBox="0 0 ${SVG_TOTAL_PX} ${SVG_TOTAL_PX}"`));
    });

    test('64 squares alternate between the two square colours', () => {
      assert.equal(countMatches(svg, /<rect [^>]*fill="#f0d9b5"/g), 32);
      assert.equal(countMatches(svg, /<rect [^>]*fill="#b58863"/g), 32);
      assert.equal(countMatches(svg, /<rect /g), 67);
    });

    test('coordinate labels are present (a-h, 1-8)', () => {
      for (const ch of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', '1', '8']) {
        assert.ok(
          svg.includes(`>${ch}</text>`),
          `missing coordinate label ${ch}`
        );
      }
    });
  });
});
