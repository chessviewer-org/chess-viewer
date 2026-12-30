import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { createPosition } from '@/modules/latex/project/positions';
import {
  DEFAULT_SETTINGS,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { PreviewPanel } from '@/views/latex/components/PreviewPanel/PreviewPanel';
import { previewSheet } from '@/views/latex/utils/layoutFit';

import { cleanup, render, screen } from '@tests/support/domEnvironment';

afterEach(cleanup);

describe('preview sheet', () => {
  const document = {
    ...DEFAULT_SETTINGS,
    mode: 'document' as const,
    latexPackage: 'skak' as const,
    boardSize: 'small' as const,
    paper: 'a4' as const,
    fontSize: 11 as const,
    marginMm: 20
  };

  const near = (actual: number, expected: number) =>
    assert.ok(
      Math.abs(actual - expected) < 0.001,
      `${actual} is not ${expected}`
    );

  test('takes its size and margin from the chosen paper', () => {
    for (const [paper, width, height] of [
      ['a4', 210, 297],
      ['a5', 148, 210],
      ['letter', 216, 279]
    ] as const) {
      const sheet = previewSheet({ ...document, paper, marginMm: 17 });
      assert.deepEqual(
        [sheet.widthMm, sheet.heightMm, sheet.marginMm],
        [width, height, 17]
      );
    }
  });

  test('converts the board and font sizes from points to millimetres', () => {
    const small = previewSheet(document);
    near(small.boardMm, 42.8625);
    near(small.fontMm, 3.8806);
    const large = previewSheet({
      ...document,
      boardSize: 'large',
      fontSize: 12
    });
    near(large.boardMm, 85.0547);
    near(large.fontMm, 4.2333);
  });

  test('drops a row as soon as boards and captions stop fitting', () => {
    const rows = (patch: Partial<typeof DEFAULT_SETTINGS>) =>
      previewSheet({ ...document, ...patch }).rows;
    assert.equal(rows({ marginMm: 36 }), 3);
    assert.equal(rows({ marginMm: 37 }), 2);
    assert.equal(rows({ marginMm: 36, fontSize: 12 }), 2);
    assert.equal(rows({ marginMm: 37, fontSize: 10 }), 3);
    assert.equal(rows({ marginMm: 36, boardSize: 'large' }), 1);
  });

  test('keeps one row when a board is taller than the page', () => {
    const sheet = previewSheet({
      ...document,
      boardSize: 'large',
      paper: 'a5',
      marginMm: 50
    });
    assert.equal(sheet.rows, 1);
  });

  test('crops figures and snippets to the diagrams whatever the paper', () => {
    for (const [mode, width] of [
      ['standalone', 182],
      ['snippet', 133.7083]
    ] as const) {
      const cropped = { ...document, mode, columns: 2 };
      const sheet = previewSheet(cropped);
      near(sheet.widthMm, width);
      assert.deepEqual(
        [sheet.heightMm, sheet.marginMm, sheet.rows],
        [null, 6, 3]
      );
      assert.equal(previewSheet({ ...cropped, columns: 1 }).rows, 2);
      assert.deepEqual(
        previewSheet({ ...cropped, paper: 'a5', marginMm: 50 }),
        sheet
      );
    }
  });
});

describe('LaTeX PreviewPanel', () => {
  const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

  function preview(page: number, patch: Partial<StudioSettings> = {}) {
    const { container } = render(
      h(
        BoardAppearanceProvider,
        null,
        h(PreviewPanel, {
          build: { code: 'source', skipped: [], error: null },
          positions: [...Array(7).fill(FEN), 'not a position'].map((fen) =>
            createPosition(fen)
          ),
          settings: {
            ...DEFAULT_SETTINGS,
            latexPackage: 'skak',
            boardSize: 'small',
            paper: 'a4',
            fontSize: 11,
            marginMm: 36,
            columns: 2,
            ...patch
          },
          view: { mode: 'preview', pages: { preview: page, code: 0 } },
          onViewChange: () => {}
        })
      )
    );
    return Array.from(container.querySelectorAll('img'), (image) =>
      image.getAttribute('alt')
    );
  }

  const diagrams = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => `Diagram ${from + i}`);

  test('fills a sheet with the rows that fit and moves the rest on', () => {
    assert.deepEqual(preview(0), diagrams(1, 6));
    assert.equal(screen.getByText('Page 1 of 2').localName, 'span');
    cleanup();
    assert.deepEqual(preview(1), diagrams(7, 7));
  });

  test('repaginates when the margin or the columns change', () => {
    assert.deepEqual(preview(0, { marginMm: 37 }), diagrams(1, 4));
    cleanup();
    assert.deepEqual(preview(0, { marginMm: 37, columns: 3 }), diagrams(1, 6));
    cleanup();
    assert.deepEqual(preview(0, { columns: 4 }), diagrams(1, 7));
    assert.equal(screen.queryByText(/^Page /), null);
  });
});
