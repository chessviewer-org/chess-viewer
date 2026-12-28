import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { hintColor, threatColor } from '@/lib/color/accent';
import { hsvToRgb, rgbToHsv } from '@/lib/color/hsv';
import {
  CVD_KINDS,
  distance,
  fromOklch,
  hueChroma,
  lightContrast,
  luminance,
  parseColor,
  type Rgb,
  simulate,
  toHex,
  toLab
} from '@/lib/color/space';

const RED: Rgb = [255, 0, 0];
const GREEN: Rgb = [0, 255, 0];
const BLUE: Rgb = [0, 0, 255];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

function close(actual: readonly number[], expected: number[], within: number) {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of actual.entries())
    assert.ok(
      Math.abs(value - expected[index]!) <= within,
      `${actual.join(', ')} is not ${expected.join(', ')}`
    );
}

describe('colour text', () => {
  test('reads short, long and translucent hex and rgb()', () => {
    const cases: Array<[string, Rgb | null]> = [
      ['#1af', [17, 170, 255]],
      ['  #12AbfF ', [18, 171, 255]],
      ['#12abff80', [18, 171, 255]],
      ['rgb(1, 20,255)', [1, 20, 255]],
      ['rgba(9 8 7 / 50%)', [9, 8, 7]],
      ['#1af8', [17, 170, 255]],
      ['#12345', null],
      ['#1234567', null],
      ['x#123456', null],
      ['red', null],
      ['', null]
    ];
    for (const [text, expected] of cases)
      assert.deepEqual(parseColor(text), expected, text);
  });

  test('writes six rounded digits', () => {
    assert.equal(toHex([0, 9.6, 254.5]), '#000aff');
  });
});

describe('colour measures', () => {
  test('contrast follows the WCAG reference ratios', () => {
    const contrastRatio = (a: Rgb, b: Rgb) =>
      lightContrast(luminance(a), luminance(b));
    close([contrastRatio(WHITE, BLACK)], [21], 1e-9);
    close([contrastRatio(BLACK, WHITE)], [21], 1e-9);
    close([contrastRatio(WHITE, [118, 118, 118])], [4.54], 0.005);
    close([contrastRatio(RED, WHITE)], [3.998], 0.001);
    close([contrastRatio(GREEN, WHITE)], [1.372], 0.001);
    close([contrastRatio(BLUE, WHITE)], [8.592], 0.001);
    close([contrastRatio([10, 10, 10], BLACK)], [1.0607], 0.0001);
    assert.equal(contrastRatio(RED, RED), 1);
  });

  test('OKLab matches the published values of the primaries', () => {
    close(toLab(RED), [0.628, 0.2249, 0.1258], 1e-4);
    close(toLab(GREEN), [0.8664, -0.2339, 0.1795], 1e-4);
    close(toLab(BLUE), [0.452, -0.0325, -0.3115], 1e-4);
    close(toLab(WHITE), [1, 0, 0], 1e-4);
    close(toLab([120, 60, 30]), [0.4272, 0.0659, 0.067], 1e-4);
  });

  test('hue and chroma describe the same colour and convert back', () => {
    for (const rgb of [RED, GREEN, BLUE, [120, 60, 30] as const]) {
      const lab = toLab(rgb);
      const { chroma, hue } = hueChroma(lab);
      assert.ok(hue >= 0 && hue < 360);
      close(fromOklch(lab[0], chroma, hue)!, [...rgb], 0.01);
    }
    const { chroma, hue } = hueChroma(toLab(BLUE));
    close([chroma, hue], [0.3132, 264.05], 0.01);
  });

  test('a colour the screen cannot show is refused', () => {
    assert.equal(fromOklch(0.9, 0.3, 30), null);
    assert.equal(fromOklch(0.1, 0.3, 30), null);
    assert.equal(fromOklch(1.01, 0, 0), null);
  });

  test('distance is Euclidean over all three axes', () => {
    assert.equal(distance([1, 2, 3], [3, 5, 9]), 7);
  });

  test('colour blindness keeps white and moves the primaries', () => {
    const PRIMARIES = [RED, GREEN, BLUE, WHITE, [120, 60, 30] as const];
    assert.deepEqual(
      CVD_KINDS.map((kind) =>
        PRIMARIES.map((rgb) => toHex(simulate(rgb, kind)))
      ),
      [
        ['#6d5f00', '#ffe500', '#0059ff', '#ffffff', '#4d441b'],
        ['#a39000', '#efd63a', '#003dfb', '#ffffff', '#5b521d'],
        ['#ff000f', '#00f7d9', '#006b96', '#ffffff', '#843035']
      ]
    );
  });
});

describe('marks on every board', () => {
  test('hint and threat keep their chosen colours', () => {
    const boards = [
      ['#f0d9b5', '#b58863', '#1b71bc', '#55120b'],
      ['#ffffff', '#769656', '#d3bf46', '#c13140'],
      ['#dee3e6', '#8ca2ad', '#083900', '#c13140'],
      ['#000000', '#ffffff', '#17843f', '#e53935'],
      ['#f5c400', '#e53935', '#53a3f2', '#55120b'],
      ['#e53935', '#b71c1c', '#f5c400', '#f7a597'],
      ['#101010', '#202020', '#f5c400', '#e53935'],
      ['#9b59b6', '#8e44ad', '#f5c400', '#fa6a57'],
      ['#00ff00', '#ff00ff', '#3c812b', '#c13425'],
      ['#777777', '#777777', '#f5c400', '#f7a597'],
      ['#f8e0e0', '#c04040', '#59b842', '#e28247'],
      ['#e8f0ff', '#3060c0', '#59b842', '#fa676e'],
      ['#80ffff', '#008080', '#c09910', '#fa676e'],
      ['#ffa500', '#ff8c00', '#1b71bc', '#7c140a']
    ];
    assert.deepEqual(
      boards.map(([light, dark]) => [
        light,
        dark,
        hintColor(light!, dark!),
        threatColor(light!, dark!)
      ]),
      boards
    );
  });

  test('unreadable squares use the standard colours', () => {
    assert.equal(hintColor('nope', ''), '#f5c400');
    assert.equal(threatColor('nope', ''), '#e53935');
  });
});

describe('colour picker conversion', () => {
  test('known colours in every sector of the wheel', () => {
    const cases: Array<[number[], number[]]> = [
      [
        [255, 0, 0],
        [0, 1, 1]
      ],
      [
        [255, 255, 0],
        [1 / 6, 1, 1]
      ],
      [
        [0, 255, 0],
        [2 / 6, 1, 1]
      ],
      [
        [0, 255, 255],
        [3 / 6, 1, 1]
      ],
      [
        [0, 0, 255],
        [4 / 6, 1, 1]
      ],
      [
        [255, 0, 255],
        [5 / 6, 1, 1]
      ],
      [
        [255, 0, 51],
        [58 / 60, 1, 1]
      ],
      [
        [128, 64, 32],
        [1 / 18, 0.75, 128 / 255]
      ],
      [
        [51, 204, 102],
        [7 / 18, 0.75, 0.8]
      ],
      [
        [102, 51, 204],
        [13 / 18, 0.75, 0.8]
      ],
      [
        [51, 51, 51],
        [0, 0, 0.2]
      ],
      [
        [0, 0, 0],
        [0, 0, 0]
      ]
    ];
    for (const [[r, g, b], hsv] of cases) {
      const { h, s, v } = rgbToHsv(r!, g!, b!);
      close([h, s, v], hsv, 1e-12);
      assert.deepEqual(hsvToRgb(h, s, v), { r, g, b });
    }
  });

  test('a full turn and a negative hue wrap around', () => {
    assert.deepEqual(hsvToRgb(1, 1, 1), { r: 255, g: 0, b: 0 });
    assert.deepEqual(hsvToRgb(-1 / 6, 1, 1), { r: 255, g: 0, b: 255 });
  });
});
