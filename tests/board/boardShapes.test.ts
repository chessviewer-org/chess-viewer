import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { type ComponentProps, createElement as h } from 'react';

import { BoardShapes } from '@/modules/board/components/BoardShapes';

import { cleanup, render } from '@tests/support/domEnvironment';

type Props = ComponentProps<typeof BoardShapes>;

function draw(props: Partial<Props>) {
  const { container } = render(
    h(BoardShapes, {
      arrows: [],
      shapes: [],
      highlights: [],
      pending: null,
      flipped: false,
      ...props
    })
  );
  const all = (tag: string) => container.querySelectorAll(tag);
  const numbers = (tag: string, ...names: string[]) =>
    all(tag).map((element) =>
      names.map((name) => Number(Number(element.getAttribute(name)).toFixed(2)))
    );
  return { all, numbers };
}

describe('board shapes', () => {
  afterEach(cleanup);

  test('an empty layer renders nothing', () => {
    assert.equal(draw({}).all('svg').length, 0);
  });

  test('an arrow runs between square centres and leaves room for its head', () => {
    const arrow = { from: [6, 4], to: [4, 4], rank: 0, tone: 'hint' } as const;
    const upright = draw({ arrows: [arrow] as Props['arrows'] });
    assert.deepEqual(upright.numbers('line', 'x1', 'y1', 'x2', 'y2'), [
      [4.5, 6.38, 4.5, 4.82]
    ]);
    const head = ({ all }: typeof upright) =>
      all('polygon')[0]!
        .getAttribute('points')!
        .split(/[ ,]/)
        .map((value) => Number(Number(value).toFixed(2)));
    assert.deepEqual(head(upright), [4.5, 4.5, 4.7, 4.82, 4.3, 4.82]);
    cleanup();
    const turned = draw({ arrows: [arrow] as Props['arrows'], flipped: true });
    assert.deepEqual(turned.numbers('line', 'x1', 'y1', 'x2', 'y2'), [
      [3.5, 1.62, 3.5, 3.18]
    ]);
    cleanup();
    const slanted = draw({
      shapes: [{ from: [7, 0], to: [3, 3], brush: 'red' }]
    });
    assert.deepEqual(
      slanted.numbers('line', 'x1', 'y1', 'x2', 'y2', 'stroke-width'),
      [[0.57, 7.4, 3.31, 3.76, 0.15]]
    );
    assert.deepEqual(head(slanted), [3.5, 3.5, 3.47, 3.88, 3.15, 3.64]);
  });

  test('only a shape that ends where it starts is a ring', () => {
    const kinds = (from: [number, number], to: [number, number]) => {
      const { all } = draw({ shapes: [{ from, to, brush: 'green' }] });
      const found = [all('circle').length, all('line').length];
      cleanup();
      return found;
    };
    assert.deepEqual(kinds([3, 4], [3, 4]), [1, 0]);
    for (const to of [
      [4, 4],
      [3, 3],
      [4, 3]
    ] as [number, number][])
      assert.deepEqual(kinds([3, 4], to), [0, 1], String(to));
    assert.deepEqual(kinds([4, 4], [3, 4]), [0, 1]);
    assert.deepEqual(kinds([4, 4], [4, 3]), [0, 1]);
  });

  test('the best line is wider and threats have their own class', () => {
    const { all, numbers } = draw({
      arrows: [
        { from: [6, 4], to: [4, 4], rank: 0, tone: 'hint' },
        { from: [1, 0], to: [2, 0], rank: 1, tone: 'threat' }
      ] as Props['arrows']
    });
    assert.deepEqual(numbers('line', 'stroke-width'), [[0.17], [0.12]]);
    assert.deepEqual(
      all('g').map((group) => group.className.trim()),
      ['arrow hint best', 'arrow threat alternative']
    );
  });

  test('a shape on one square is a ring and a dragged one is an arrow', () => {
    const { all, numbers } = draw({
      shapes: [
        { from: [0, 0], to: [0, 0], brush: 'green' },
        { from: [7, 0], to: [7, 7], brush: 'red' }
      ],
      pending: { from: [3, 3], to: [3, 3], brush: 'blue' }
    });
    assert.deepEqual(numbers('circle', 'cx', 'cy', 'r', 'stroke-width'), [
      [0.5, 0.5, 0.45, 0.07],
      [3.5, 3.5, 0.45, 0.07]
    ]);
    assert.deepEqual(
      all('circle').map((ring) => ring.className.trim()),
      ['ring green drawn', 'ring blue pending']
    );
    assert.deepEqual(
      all('g').map((group) => group.className.trim()),
      ['arrow red drawn']
    );
  });

  test('highlights cover their square in both orientations', () => {
    const highlights = [{ square: [1, 2], brush: 'yellow' }] as const;
    assert.deepEqual(
      draw({ highlights }).numbers('rect', 'x', 'y', 'width', 'height'),
      [[2, 1, 1, 1]]
    );
    cleanup();
    assert.deepEqual(
      draw({ highlights, flipped: true }).numbers('rect', 'x', 'y'),
      [[5, 6]]
    );
  });
});
