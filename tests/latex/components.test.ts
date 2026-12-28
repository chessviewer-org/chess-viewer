import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import type { StudioSettings } from '@/modules/latex/project/projectModel';
import { DEFAULT_SETTINGS } from '@/modules/latex/project/projectModel';
import { Pager } from '@/views/latex/components/controls/Pager';
import { SettingsPanel } from '@/views/latex/components/SettingsPanel';
import { estimateFit } from '@/views/latex/utils/layoutFit';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

function panel(patch: Partial<StudioSettings> = {}, fairyPosition = false) {
  const changes: Array<Partial<StudioSettings>> = [];
  const settings = { ...DEFAULT_SETTINGS, ...patch };
  const view = render(
    h(SettingsPanel, {
      settings,
      fairyPosition,
      onChange: (change) => void changes.push(change)
    })
  );
  return { changes, view };
}

describe('LaTeX SettingsPanel', () => {
  test('selects the current package and reports a different one', () => {
    const { changes } = panel({ latexPackage: 'chessboard' });
    assert.deepEqual(
      screen
        .getAllByRole('radio')
        .map((radio) => [
          radio.textContent.startsWith('Annotated'),
          radio.getAttribute('aria-checked')
        ])
        .filter(([, checked]) => checked === 'true'),
      [[true, 'true']]
    );
    user.click(screen.getByRole('radio', { name: /^Classic board/ }));
    assert.deepEqual(changes, [{ latexPackage: 'skak' }]);
  });

  test('allows only the problem diagram package for fairy positions', () => {
    panel({}, true);
    assert.deepEqual(
      screen
        .getAllByRole('radio')
        .filter((radio) => !radio.disabled)
        .map((radio) => radio.textContent.startsWith('Problem diagram')),
      [true]
    );
    assert.equal(screen.getAllByRole('radio').length, 3);
  });

  test('replaces board switches with a fixed-layout note for problem diagrams', () => {
    panel({ latexPackage: 'diagram' });
    assert.equal(screen.queryByRole('switch', { name: 'Coordinates' }), null);
    assert.match(
      screen.getByText(/^Problem diagrams always print White/).textContent,
      /without coordinates/
    );
  });

  test('shows the side-to-move switch only for annotated boards', () => {
    const { changes } = panel({ latexPackage: 'chessboard', showMover: true });
    user.click(screen.getByRole('switch', { name: 'Side-to-move marker' }));
    assert.deepEqual(changes, [{ showMover: false }]);
    cleanup();
    panel({ latexPackage: 'skak' });
    assert.equal(
      screen.queryByRole('switch', { name: 'Side-to-move marker' }),
      null
    );
    assert.equal(
      screen.getByRole('switch', { name: 'Coordinates' }).localName,
      'button'
    );
  });

  test('edits page options only for the document output', () => {
    const { changes } = panel({ mode: 'document' });
    user.type(screen.getByLabelText('Title'), 'Selected problems');
    user.click(screen.getByRole('button', { name: 'Snippet' }));
    assert.deepEqual(changes, [
      { title: 'Selected problems' },
      { mode: 'snippet' }
    ]);
    cleanup();
    panel({ mode: 'snippet' });
    assert.equal(screen.queryByRole('textbox', { name: 'Title' }), null);
    assert.match(
      screen.getByText(/apply to the Document output/).textContent,
      /^Title, paper, font size and margins/
    );
  });

  test('confirms the fit or offers the widest row that fits', () => {
    const fitting = { boardSize: 'normal', columns: 1 } as const;
    assert.equal(estimateFit({ ...DEFAULT_SETTINGS, ...fitting }).fits, true);
    panel(fitting);
    assert.match(
      screen.getByRole('status').textContent,
      /^Fits: each board is about \d+ mm/
    );
    cleanup();
    const crowded = { boardSize: 'large', columns: 4 } as const;
    const report = estimateFit({ ...DEFAULT_SETTINGS, ...crowded });
    assert.equal(report.fits, false);
    assert.ok(report.maxColumns > 0);
    const { changes } = panel(crowded);
    assert.match(screen.getByRole('alert').textContent, /so they will overlap/);
    user.click(
      screen.getByRole('button', { name: `Use ${report.maxColumns} per row` })
    );
    assert.deepEqual(changes, [{ columns: report.maxColumns }]);
  });
});

describe('Pager', () => {
  test('renders nothing for a single page unless asked to', () => {
    const pager = (alwaysVisible: boolean) =>
      h(Pager, {
        page: 0,
        pageCount: 1,
        label: 'Code',
        onChange: () => {},
        alwaysVisible
      });
    const view = render(pager(false));
    assert.equal(screen.queryByRole('navigation'), null);
    view.rerender(pager(true));
    assert.equal(
      screen.getByRole('navigation', { name: 'Code pages' }).localName,
      'nav'
    );
  });

  test('moves between pages and disables the ends', () => {
    const pages: number[] = [];
    const pager = (page: number) =>
      h(Pager, {
        page,
        pageCount: 3,
        label: 'Code',
        onChange: (next) => void pages.push(next)
      });
    const view = render(pager(0));
    assert.equal(screen.getByText('Page 1 of 3').localName, 'span');
    assert.equal(
      screen.getByRole('button', { name: 'Previous page' }).disabled,
      true
    );
    user.click(screen.getByRole('button', { name: 'Next page' }));
    view.rerender(pager(2));
    assert.equal(
      screen.getByRole('button', { name: 'Next page' }).disabled,
      true
    );
    user.click(screen.getByRole('button', { name: 'Previous page' }));
    assert.deepEqual(pages, [1, 1]);
  });
});
