import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import {
  FAIRY_DIR,
  fairyPiecesForSet,
  neutralPiece,
  rotatedPiece
} from '@scripts/fairy-pieces.mjs';

import { PIECE_DIR, PUBLIC_DIR } from './exportFixtures';

const art = (id: string) =>
  `<svg viewBox="-5 0 10 20"><g id="${id}"/><use href="#${id}"/></svg>`;

describe('generated fairy artwork', () => {
  test('every published file is what the generator writes now', () => {
    const sets = readdirSync(PIECE_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    assert.equal(sets.length, 20);
    for (const set of sets) {
      const files = fairyPiecesForSet((name) =>
        readFileSync(join(PIECE_DIR, set, name), 'utf8')
      );
      const published = join(PUBLIC_DIR, FAIRY_DIR, set);
      assert.deepEqual(readdirSync(published).sort(), [...files.keys()].sort());
      for (const [name, svg] of files) {
        assert.ok(
          readFileSync(join(published, name), 'utf8') === svg,
          `${set}/${name} is out of date; run pnpm pieces:fairy`
        );
        assert.doesNotMatch(svg, /<image|data:/, `${set}/${name}`);
      }
    }
  });

  test('a rotated piece is centred in the shared box and turned', () => {
    assert.equal(
      rotatedPiece(art('a'), 90),
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100" width="512" height="512">' +
        '<g transform="rotate(90 50 50)"><g transform="translate(50 0) scale(5)"><g id="p-a"/><use href="#p-a"/></g></g></svg>\n'
    );
  });

  test('a neutral piece shows half of each colour without shared ids', () => {
    const svg = neutralPiece(art('a'), art('a'));
    assert.match(
      svg,
      /<mask id="left" [^>]+><rect x="0" width="50" height="100" fill="#fff"\/><\/mask><mask id="right" [^>]+><rect x="50" width="50" height="100" fill="#fff"\/><\/mask>/
    );
    assert.match(
      svg,
      /<g mask="url\(#left\)">.*id="w-a".*<g mask="url\(#right\)">.*id="b-a"/
    );
  });

  test('artwork without a size is refused', () => {
    assert.throws(() => rotatedPiece('<svg><path/></svg>', 90), {
      message: 'Piece artwork has no usable viewBox or body'
    });
  });
});
