import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { createPosition } from '@/modules/latex/project/positions';
import { type BoardPreviewPosition } from '@/modules/latex/project/projectModel';
import {
  boardPreviewPosition,
  previewDataUri
} from '@/views/latex/utils/boardPreview';

import { pieceSetGlyphs } from '@tests/support/previewGlyphs';

import { decoded, FEN, GLYPHS, OPTIONS } from './previewFixtures';

describe('LaTeX preview', () => {
  describe('LaTeX board preview inputs', () => {
    test('keeps metadata outside the memoized board props', () => {
      const position = createPosition(FEN, {
        squares: 'e4',
        rings: 'f7',
        arrows: 'e2-e4'
      });
      const edited = {
        ...position,
        author: 'Loyd',
        source: 'Collection',
        caption: 'A new title',
        solution: '1.Qd3!',
        captionStyle: 'study' as const,
        stipulation: '#2',
        remark: 'Another remark'
      };

      assert.deepEqual(
        boardPreviewPosition(position),
        boardPreviewPosition(edited)
      );
      assert.equal(
        previewDataUri(position, OPTIONS, GLYPHS),
        previewDataUri(boardPreviewPosition(edited), OPTIONS, GLYPHS)
      );
    });

    test('retains every field that changes the printed board', () => {
      const position = createPosition(FEN, {
        squares: 'e4',
        rings: 'f7',
        arrows: 'e2-e4'
      });
      const original = previewDataUri(
        boardPreviewPosition(position),
        OPTIONS,
        GLYPHS
      );
      const changes: BoardPreviewPosition = {
        fen: '8/8/8/3k4/8/4K3/2Q5/8 w - - 0 1',
        flipped: true,
        squares: 'd5',
        rings: 'e6',
        arrows: 'd2-d4',
        squareColor: '#112233',
        ringColor: '#445566',
        arrowColor: '#778899'
      };
      for (const key of Object.keys(
        changes
      ) as (keyof BoardPreviewPosition)[]) {
        const changed = boardPreviewPosition({
          ...position,
          [key]: changes[key]
        });
        assert.notEqual(
          previewDataUri(changed, OPTIONS, GLYPHS),
          original,
          key
        );
      }
    });

    test('does not include marks in plain thumbnails', () => {
      const position = createPosition(FEN);
      const edited = {
        ...position,
        squares: 'd5',
        rings: 'f7',
        arrows: 'e2-e4',
        squareColor: '#112233'
      };
      const options = { size: 40, showAnnotations: false };
      assert.equal(
        previewDataUri(position, options, GLYPHS),
        previewDataUri(boardPreviewPosition(edited), options, GLYPHS)
      );
    });

    test('retains neutral, rotated and named fairy pieces', () => {
      const fens = [
        '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/8 b - - 12 34',
        'BeginProblem Pieces White Ka1 Ga4 Black Kh8 Neutral LIe4 EndProblem'
      ];
      for (const fen of fens) {
        const position = createPosition(fen, { flipped: true });
        const image = previewDataUri(
          boardPreviewPosition(position),
          OPTIONS,
          GLYPHS
        );
        assert.ok(image, fen);
        assert.equal(image, previewDataUri(position, OPTIONS, GLYPHS));
        const svg = decodeURIComponent(image.slice(image.indexOf(',') + 1));
        assert.match(svg, /<svg/);
        assert.match(svg, /clipPath/);
      }
    });

    test('keeps invalid diagrams out of the image renderer', () => {
      assert.equal(
        previewDataUri(
          boardPreviewPosition(createPosition('invalid')),
          OPTIONS,
          GLYPHS
        ),
        null
      );
    });

    test('draws hatching, board base and halos as seamless vectors', () => {
      const position = createPosition(FEN, { squares: 'd5', arrows: 'd2-d4' });
      for (const fen of [FEN, '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/K6k b - - 0 1']) {
        const svg = decoded(
          previewDataUri({ ...position, fen }, OPTIONS, GLYPHS)
        );
        assert.doesNotMatch(
          svg,
          /<pattern|fill="url\(#cv-hatch\)"|<filter|url\(#cv-halo\)/
        );
        assert.match(
          svg,
          /<rect x="1" y="1" width="240" height="240" fill="#ffffff"\/>/
        );
        assert.equal(svg.match(/<clipPath id="cv-hatch">/g)?.length, 1);
        assert.equal(
          svg.match(
            /<rect x="[\d.]+" y="[\d.]+" width="30" height="30" fill="#ffffff"\/>/g
          ),
          null
        );
        assert.ok(
          svg.indexOf('clip-path="url(#cv-hatch)"') < svg.indexOf('<svg x=')
        );
        assert.match(svg, /class="cv-halo"/);
        for (const [, width] of svg.matchAll(/<rect [^>]*width="([\d.]+)"/g))
          assert.ok(
            Number(width) <= 242,
            `rect wider than the board: ${width}`
          );
      }
    });

    test('keeps thumbnail boards white with grey dark squares', () => {
      for (const fen of [FEN, '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/K6k b - - 0 1']) {
        const svg = decoded(
          previewDataUri(
            createPosition(fen),
            { ...OPTIONS, size: 120, thumbnail: true },
            GLYPHS
          )
        );
        assert.doesNotMatch(svg, /id="cv-hatch"|class="cv-halo"/);
        assert.match(svg, /<rect[^>]*fill="#ffffff"/);
        assert.equal(svg.match(/<rect[^>]*fill="#d9d9d9"/g)?.length, 32);
      }
    });
  });

  describe('LaTeX preview pieces', () => {
    test('draw every piece with the selected global set', () => {
      const merida = pieceSetGlyphs('merida');
      for (const fen of [FEN, '-B7/1*1B6/2-*2r5/3*3q4/8/8/8/K6k b - - 0 1']) {
        const position = createPosition(fen);
        const cburnett = decoded(previewDataUri(position, OPTIONS, GLYPHS));
        assert.match(cburnett, /M22\.5 11\.63/, fen);
        assert.doesNotMatch(cburnett, /viewBox="0 0 50 50"/, fen);
        const other = decoded(previewDataUri(position, OPTIONS, merida));
        assert.match(other, /viewBox="0 0 50 50"/, fen);
        assert.match(other, /id="cv-wK-a"/, fen);
        assert.doesNotMatch(other, /M22\.5 11\.63/, fen);
      }
    });

    test('fill more of the square in thumbnails only', () => {
      const boxes = (thumbnail: boolean) => {
        const svg = decoded(
          previewDataUri(
            createPosition(FEN),
            { ...OPTIONS, size: 120, thumbnail },
            GLYPHS
          )
        );
        return [
          svg.split('<svg x="-3" y="-3" width="51" height="51" viewBox="')
            .length,
          svg.split('<svg width="45" height="45" viewBox="').length
        ];
      };
      assert.deepEqual(boxes(true), [4, 1]);
      assert.deepEqual(boxes(false), [1, 6]);
    });

    test('thicken piece outlines only on small boards', () => {
      const position = createPosition(FEN);
      const thumb = decoded(
        previewDataUri(position, { size: 104, showAnnotations: false }, GLYPHS)
      );
      assert.match(
        thumb,
        /<\/title><style>svg svg svg \[stroke="#000"\]\{stroke-width:3\.12px\}<\/style>/
      );
      assert.doesNotMatch(
        decoded(
          previewDataUri(position, { size: 320, showAnnotations: true }, GLYPHS)
        ),
        /<style>svg svg svg/
      );
    });
  });
});
