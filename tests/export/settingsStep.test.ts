import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { NO_MARKS } from '@/modules/board/boardMarks';
import { BoardStyleStep } from '@/views/export/components/BoardStyleStep';
import { ExportSettingsStep } from '@/views/export/components/ExportSettingsStep';
import { useExportWizard } from '@/views/export/hooks/useExportWizard';
import type { HomeStateForExport } from '@/views/export/utils/exportPageTypes';

import { resetBrowser } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let exported: boolean[] = [];

function Step({ isComposition }: { isComposition: boolean }) {
  return h(ExportSettingsStep, {
    wizard: useExportWizard(),
    onExport: (asZip) => void exported.push(asZip),
    isComposition
  });
}

const open = (isComposition = false) => render(h(Step, { isComposition }));
const button = (name: string) => screen.getByRole('button', { name });
const names = () => screen.getByLabelText('File Name');
const folder = () => screen.getByLabelText('Folder Name');
const keepFolder = () =>
  user.click(screen.getByLabelText('Save the files into a folder'));
const hints = () =>
  [...document.querySelectorAll('.step .hint')].map(
    ({ textContent }) => textContent
  );
const files = () =>
  [...document.querySelectorAll('.outputName')].map(
    ({ textContent }) => textContent
  );
const downloads = () =>
  [...document.querySelectorAll('.downloads button')].map((item) => [
    item.textContent,
    item.getAttribute('aria-label')
  ]);

beforeEach(async () => {
  cleanup();
  exported = [];
  await resetBrowser();
});

describe('the settings of an export', () => {
  test('two formats are two files or one archive', () => {
    open();
    assert.equal(
      names().getAttribute('placeholder'),
      'e.g. diagram-1, diagram-2'
    );
    assert.equal(names().getAttribute('maxlength'), '240');
    assert.equal(folder().getAttribute('maxlength'), '240');
    assert.equal(folder().disabled, true);
    assert.deepEqual(hints(), [
      'One name per format, separated by commas, in the order JPEG, PNG.',
      'Optional. Until it is enabled, each format downloads as a separate file.'
    ]);
    const defaults = files();
    assert.equal(defaults.length, 2);
    assert.match(defaults.join(), /\.jpg,.*\.png$/);
    assert.deepEqual(downloads(), [
      ['Download 2 files', null],
      ['Download ZIP', 'Download as ZIP archive chessboard-export.zip']
    ]);
    for (const item of document.querySelectorAll('.downloads button'))
      user.click(item);
    assert.deepEqual(exported, [false, true]);
  });

  test('one format is one file with a name of its own', () => {
    open();
    user.click(button('PNG'));
    assert.equal(names().getAttribute('placeholder'), 'chessboard');
    assert.equal(hints()[0], 'Leave empty to use the default name.');
    assert.deepEqual(downloads(), [['Download', null]]);
    user.type(names(), 'Mate');
    assert.deepEqual(files(), ['Mate.jpg']);
  });

  test('a folder is downloaded as a whole', () => {
    open();
    user.click(button('PNG'));
    keepFolder();
    assert.equal(folder().disabled, false);
    user.type(folder(), 'Studies');
    assert.equal(files()[0], 'Studies/');
    assert.equal(
      hints()[1],
      'Chrome and Edge ask where to create the folder. Other browsers save it as a ZIP archive.'
    );
    assert.deepEqual(downloads(), [
      ['Download folder', null],
      ['Download ZIP', 'Download as ZIP archive Studies.zip']
    ]);
    keepFolder();
    user.click(button('PNG'));
    assert.equal(
      downloads()[1]![1],
      'Download as ZIP archive chessboard-export.zip'
    );
  });

  test('names that cannot be used are explained at their own field', () => {
    open();
    const notices = () =>
      [...document.querySelectorAll('.notice')].map(
        (notice) =>
          notice.closest('.group')!.querySelector('label')!.textContent
      );
    assert.deepEqual(notices(), []);
    assert.equal(names().getAttribute('aria-invalid'), null);
    assert.equal(document.querySelectorAll('p.error').length, 0);
    user.type(names(), 'a, b, c');
    assert.equal(names().getAttribute('aria-invalid'), 'true');
    assert.equal(document.querySelectorAll('p.error').length, 1);
    user.type(names(), 'a?');
    assert.deepEqual(notices(), ['File Name']);
    keepFolder();
    user.type(folder(), 'b?');
    assert.deepEqual(notices(), ['Folder Name']);
  });

  test('the details of a problem are printed unless turned off', () => {
    const label = 'Print the problem details below the diagram';
    open();
    assert.equal(document.body.textContent.includes(label), false);
    cleanup();
    open(true);
    assert.equal(screen.getByLabelText(label).checked, true);
    user.click(screen.getByLabelText(label));
    assert.equal(screen.getByLabelText(label).checked, false);
  });
});

test('the style step names no options twice and changes the set of pieces', () => {
  const chosen: string[] = [];
  const noop = () => {};
  render(
    h(
      BoardAppearanceProvider,
      null,
      h(BoardStyleStep, {
        homeState: {
          fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
          pieceStyle: 'cburnett',
          lightSquare: '#f0d9b5',
          darkSquare: '#b58863',
          showCoords: true,
          showThinFrame: true,
          flipped: false,
          marks: NO_MARKS,
          setLightSquare: (value: string) => void chosen.push(value),
          setDarkSquare: (value: string) => void chosen.push(value),
          setPieceStyle: (value: string) => void chosen.push(value),
          setShowCoords: noop,
          setShowThinFrame: noop
        } as unknown as HomeStateForExport
      })
    )
  );
  assert.equal(document.body.textContent.includes('Display Options'), false);
  assert.equal(document.querySelectorAll('[data-page-scroll]').length, 1);
  user.click(button('Merida'));
  user.click(button('Apply Blue theme'));
  assert.deepEqual(chosen, ['merida', '#dee3e6', '#8ca2ad']);
});
