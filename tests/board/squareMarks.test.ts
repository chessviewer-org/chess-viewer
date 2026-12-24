import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { hatchLineWidth } from 'problemist';
import { type ComponentProps, createElement as h } from 'react';

import { BoardAnnouncements } from '@/modules/board/components/BoardAnnouncements';
import { BoardBackdrop } from '@/modules/board/components/BoardBackdrop';
import { BoardRank } from '@/modules/board/components/BoardRank';

import {
  cleanup,
  render,
  type TestElement
} from '@tests/support/domEnvironment';

type Rank = ComponentProps<typeof BoardRank>;

const image = { src: '/K.svg' } as HTMLImageElement;

function rank(props: Partial<Rank> = {}) {
  const base: Rank = {
    rank: ['K', '', '', 'q', '', '', '', ''],
    row: 0,
    flipped: false,
    hatched: false,
    pieceImages: { wK: image },
    selectedCol: undefined,
    cursorCol: undefined,
    heldCol: undefined,
    destinations: undefined,
    ...props
  };
  const view = render(h(BoardRank, base));
  const cells = () =>
    [...view.container.querySelectorAll('[role="gridcell"]')] as TestElement[];
  return {
    cells,
    update: (next: Partial<Rank>) =>
      view.rerender(h(BoardRank, { ...base, ...next }))
  };
}

const columns = (cells: TestElement[], shown: (cell: TestElement) => unknown) =>
  cells.flatMap((cell, index) => (shown(cell) ? [index] : []));

afterEach(cleanup);

describe('a rank of the board', () => {
  test('names its squares and what stands on them', () => {
    assert.deepEqual(
      rank()
        .cells()
        .slice(0, 4)
        .map((cell) => cell.getAttribute('aria-label')),
      ['white king, a8', 'b8, empty', 'c8, empty', 'black queen, d8']
    );
  });

  test('puts a halo on the dark squares of a hatched board only', () => {
    const halo = (cell: TestElement) => cell.className === 'square halo';
    const { cells, update } = rank();
    assert.deepEqual(
      new Set(cells().map((cell) => cell.className)),
      new Set(['square'])
    );
    for (const [row, dark] of [
      [0, [1, 3, 5, 7]],
      [1, [0, 2, 4, 6]],
      [2, [1, 3, 5, 7]],
      [7, [0, 2, 4, 6]]
    ] as const) {
      update({ hatched: true, row });
      assert.deepEqual(columns(cells(), halo), dark, `rank ${row}`);
    }
  });

  test('marks only the chosen square, the cursor and the destinations', () => {
    const { cells, update } = rank({
      selectedCol: 2,
      cursorCol: 5,
      destinations: new Map([
        [3, true],
        [4, false]
      ])
    });
    const mark = (name: string) =>
      columns(cells(), (cell) => cell.querySelector(`.${name}`));
    const selected = () =>
      columns(cells(), (cell) => cell.getAttribute('aria-selected') === 'true');
    assert.deepEqual(
      ['selected', 'cursor', 'capture', 'destination'].map(mark),
      [[2], [5], [3], [4]]
    );
    assert.deepEqual(selected(), [2, 5]);
    update({
      selectedCol: undefined,
      cursorCol: undefined,
      destinations: undefined
    });
    assert.deepEqual(mark('mark'), []);
    assert.deepEqual(selected(), []);
  });

  test('fades the piece that is held and shows only pieces it has', () => {
    const { cells, update } = rank();
    const slots = () =>
      cells().map((cell) => {
        const slot = cell.querySelector('.pieceSlot') as unknown as {
          style: { opacity: string };
        } | null;
        return slot && Number(slot.style.opacity);
      });
    const empty = Array.from({ length: 7 }, () => null);
    assert.deepEqual(slots(), [1, ...empty]);
    update({ heldCol: 0 });
    assert.deepEqual(slots(), [0.45, ...empty]);
    update({ heldCol: 3 });
    assert.deepEqual(slots(), [1, ...empty]);
  });
});

describe('the board backdrop', () => {
  test('draws dark squares crisply, or as lines of the print width', () => {
    const show = (props: object) =>
      render(
        h(BoardBackdrop, {
          light: '#ffffff',
          dark: '#123456',
          hatched: false,
          ...props
        })
      ).container;
    const [plain, crisp] = [{}, { crispSquares: true }].map((props) =>
      show(props).querySelector('path')!.getAttribute('shape-rendering')
    );
    assert.deepEqual([plain, crisp], [null, 'crispEdges']);
    const container = show({ hatched: true });
    const [squares, lines] = [...container.querySelectorAll('path')];
    assert.equal(squares!.getAttribute('d')!.match(/M/g)!.length, 32);
    assert.match(squares!.getAttribute('d')!, /^M1,0h1v1h-1zM3,0h1v1h-1z/);
    assert.equal(
      lines!.getAttribute('stroke-width'),
      String(hatchLineWidth(1))
    );
    assert.equal(lines!.getAttribute('stroke'), '#123456');
  });
});

describe('the spoken board', () => {
  test('keeps the description before the announcement', () => {
    const { container } = render(
      h(BoardAnnouncements, { description: 'Empty', announcement: 'Moved' })
    );
    assert.deepEqual(
      [...container.querySelectorAll('[aria-live="polite"]')].map(
        ({ textContent }) => textContent
      ),
      ['Empty', 'Moved']
    );
  });
});
