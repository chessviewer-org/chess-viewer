import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { boardOutlineWidth } from 'problemist';
import { type ComponentProps, createElement as h } from 'react';

import { BoardPreviewCanvas } from '@/modules/export/BoardPreviewCanvas';
import styles from '@/modules/export/styles/board-preview-canvas.module.scss';

import { cleanup, layout, render } from '@tests/support/domEnvironment';

type Props = ComponentProps<typeof BoardPreviewCanvas>;

const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const image = (complete = true) =>
  Object.assign(new Image(), { complete, naturalWidth: 45 });
const IMAGES = { wK: image(), bK: image() };

const canvas = () =>
  document.querySelector('canvas') as unknown as {
    width: number;
    height: number;
    calls: unknown[][];
    style: { width: string };
  };
const drawn = (name: string) =>
  canvas().calls.filter(([call]) => call === name).length;
const labels = (className: string) =>
  document.querySelector(`.${className}`)?.textContent ?? null;
const wrapper = () =>
  document.querySelector<HTMLElement>(`.${styles.preview}`)!;

function show(props: Partial<Props> = {}, width = 400) {
  const base: Props = { fen: KINGS, pieceImages: IMAGES, ...props };
  const view = render(h(BoardPreviewCanvas, base));
  layout(wrapper(), { top: 0, left: 0, width, height: width });
  return {
    ...view,
    update: (next: Partial<Props>) =>
      view.rerender(h(BoardPreviewCanvas, { ...base, ...next }))
  };
}

describe('the export preview', () => {
  const density = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  const setDensity = (value: number) =>
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      value
    });
  beforeEach(() => setDensity(1));
  afterEach(() => {
    cleanup();
    if (density) Object.defineProperty(window, 'devicePixelRatio', density);
    else Reflect.deleteProperty(window, 'devicePixelRatio');
  });

  test('leaves a twentieth of its width for the coordinates', () => {
    show();
    assert.deepEqual([canvas().width, canvas().height], [380, 380]);
    assert.equal(canvas().style.width, '380px');
    assert.deepEqual(
      ['--board-px', '--outline-px'].map((name) =>
        wrapper().style.getPropertyValue(name)
      ),
      ['380px', `${boardOutlineWidth(380)}px`]
    );
    assert.equal(drawn('drawImage'), 2);
  });

  test('is drawn as sharp as the screen, up to three times', () => {
    setDensity(2);
    show();
    assert.equal(canvas().width, 760);
    assert.deepEqual(
      canvas().calls.find(([call]) => call === 'setTransform'),
      ['setTransform', 2, 0, 0, 2, 0, 0]
    );
    cleanup();
    setDensity(5);
    show();
    assert.equal(canvas().width, 1140);
    assert.equal(canvas().style.width, '380px');
  });

  test('waits for a size and for its pieces', () => {
    show({}, 0);
    assert.equal(canvas().calls.length, 0);
    cleanup();
    show({ pieceImages: {} });
    assert.equal(canvas().calls.length, 0);
    cleanup();
    const { update } = show({
      piecesLoading: true,
      pieceImages: { wK: image(), bK: image(false) }
    });
    assert.equal(canvas().calls.length, 0);
    update({ piecesLoading: true, pieceImages: IMAGES });
    assert.equal(drawn('drawImage'), 2);
    cleanup();
    show({ pieceImages: { wK: image(), bK: image(false) } });
    assert.equal(drawn('drawImage'), 1);
  });

  test('shows coordinates and a frame only when asked, from either side', () => {
    const { update } = show();
    assert.deepEqual(
      [labels(styles.ranks), labels(styles.files), labels(styles.frame)],
      [null, null, null]
    );
    update({ showCoords: true });
    assert.deepEqual(
      [labels(styles.ranks), labels(styles.files)],
      ['87654321', 'abcdefgh']
    );
    update({ showCoords: true, flipped: true });
    assert.deepEqual(
      [labels(styles.ranks), labels(styles.files)],
      ['12345678', 'hgfedcba']
    );
    update({ showThinFrame: true });
    assert.equal(labels(styles.frame), '');
    assert.equal(labels(styles.ranks), null);
  });

  test('is drawn again when the position, a colour or the side changes', () => {
    const { update } = show();
    const changes: Partial<Props>[] = [
      { fen: '8/8/8/8/8/8/8/1K5k w - - 0 1' },
      { lightSquare: '#ffffff' },
      { darkSquare: '#000000' },
      { flipped: true },
      { pieceImages: { ...IMAGES } },
      {
        marks: {
          shapes: [{ from: [6, 4], to: [4, 4], brush: 'green' }],
          highlights: []
        }
      }
    ];
    let before = drawn('setTransform');
    assert.equal(before, 1);
    update({});
    assert.equal(drawn('setTransform'), before);
    for (const change of changes) {
      update(change);
      assert.equal(drawn('setTransform') > before, true);
      before = drawn('setTransform');
    }
  });

  test('says when the position is broken, but not when it is empty', () => {
    show({ fen: 'broken' });
    assert.equal(labels(styles.error), 'Invalid FEN');
    assert.equal(canvas().calls.length, 0);
    cleanup();
    show({ fen: '' });
    assert.equal(labels(styles.error), null);
    cleanup();
    show();
    assert.equal(labels(styles.error), null);
  });

  test('gives its memory back when it closes', () => {
    const { unmount } = show();
    const closed = canvas();
    unmount();
    assert.deepEqual([closed.width, closed.height], [0, 0]);
  });
});
