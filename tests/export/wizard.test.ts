import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import {
  DEFAULT_EXPORT_FILE_NAME,
  DEFAULT_EXPORT_FOLDER_NAME
} from '@/modules/export/delivery/exportJobs';
import {
  type ExportPageConfig,
  saveExportPageConfig
} from '@/modules/export/exportConfig';
import { useExportTab } from '@/views/export/hooks/useExportTab';
import { useExportWizard } from '@/views/export/hooks/useExportWizard';

import { actSync, renderHook } from '@tests/support/dom';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal,
  stubProperty
} from '@tests/support/globals';
import { browserWindow, historyCalls, location } from '@tests/support/pagesEnv';

import '@tests/support/pageFixtures';

describe('export wizard', () => {
  beforeEach(() => sessionStorage.clear());

  const mount = () => renderHook(useExportWizard);
  const NAME_ERROR =
    'Too many names for selected formats. Remove extra names or select more formats.';

  test('starts with jpeg and png at two times, eight centimetres', () => {
    const h = mount();
    const w = h.current;
    assert.deepEqual(w.selectedFormats, ['jpeg', 'png']);
    assert.equal(w.resolution, 2);
    assert.equal(w.boardSizePreset, 8);
    assert.equal(w.activeBoardSize, 8);
    assert.equal(w.customBoardSizeInput, '8');
    assert.equal(w.customBoardSizeError, null);
    assert.equal(w.multipleFormats, true);
    assert.equal(w.folderEnabled, false);
    assert.equal(w.resolvedFolderName, DEFAULT_EXPORT_FOLDER_NAME);
    assert.deepEqual(w.resolvedFileNames, {
      jpeg: DEFAULT_EXPORT_FILE_NAME,
      png: DEFAULT_EXPORT_FILE_NAME,
      svg: DEFAULT_EXPORT_FILE_NAME
    });
    h.unmount();
  });

  test('toggleFormat adds in canonical order and never removes the last format', () => {
    const h = mount();
    actSync(() => h.current.toggleFormat('svg'));
    assert.deepEqual(h.current.selectedFormats, ['jpeg', 'png', 'svg']);
    actSync(() => h.current.toggleFormat('jpeg'));
    actSync(() => h.current.toggleFormat('svg'));
    assert.deepEqual(h.current.selectedFormats, ['png']);
    assert.equal(h.current.multipleFormats, false);
    actSync(() => h.current.toggleFormat('png'));
    assert.deepEqual(h.current.selectedFormats, ['png']);
    actSync(() => h.current.toggleFormat('jpeg'));
    assert.deepEqual(h.current.selectedFormats, ['jpeg', 'png']);
    h.unmount();
  });

  test('names map to formats in canonical order', () => {
    const h = mount();
    actSync(() => h.current.updateFileNames('first, second'));
    assert.deepEqual(h.current.resolvedFileNames, {
      jpeg: 'first',
      png: 'second',
      svg: DEFAULT_EXPORT_FILE_NAME
    });
    actSync(() => h.current.toggleFormat('svg'));
    actSync(() => h.current.toggleFormat('jpeg'));
    assert.deepEqual(h.current.selectedFormats, ['png', 'svg']);
    assert.equal(h.current.fileNamesInput, 'first, second');
    assert.deepEqual(h.current.resolvedFileNames, {
      jpeg: DEFAULT_EXPORT_FILE_NAME,
      png: 'first',
      svg: 'second'
    });
    h.unmount();
  });

  test('removing a format trims surplus names but keeps shorter input untouched', () => {
    const h = mount();
    actSync(() => h.current.toggleFormat('svg'));
    actSync(() => h.current.updateFileNames('a ,  b , c'));
    actSync(() => h.current.toggleFormat('svg'));
    assert.equal(h.current.fileNamesInput, 'a, b');
    actSync(() => h.current.updateFileNames('x ,  '));
    actSync(() => h.current.toggleFormat('jpeg'));
    assert.equal(h.current.fileNamesInput, 'x ,  ');
    h.unmount();
  });

  test('too many names raises an error that clears when it is fixed', () => {
    const h = mount();
    actSync(() => h.current.updateFileNames('a,b,c'));
    assert.equal(h.current.fileNameError, NAME_ERROR);
    actSync(() => h.current.updateFileNames('a,b,,'));
    assert.equal(h.current.fileNameError, null);
    actSync(() => h.current.updateFileNames('a,b,c'));
    actSync(() => h.current.toggleFormat('svg'));
    assert.equal(h.current.fileNameError, null);
    h.unmount();
  });

  test('forbidden characters are stripped and the field is flagged', () => {
    const h = mount();
    actSync(() => h.current.updateFileNames('a/b'));
    assert.equal(h.current.fileNamesInput, 'ab');
    assert.equal(h.current.blockedCharsIn, 'file');
    actSync(() => h.current.updateFolderName('my:folder'));
    assert.equal(h.current.folderNameInput, 'myfolder');
    assert.equal(h.current.resolvedFolderName, 'myfolder');
    assert.equal(h.current.blockedCharsIn, 'folder');
    actSync(() => h.current.updateFolderName('clean'));
    assert.equal(h.current.blockedCharsIn, null);
    h.unmount();
  });

  test('custom board size is validated, clamped and only active in custom mode', () => {
    const h = mount();
    actSync(() => h.current.selectBoardSizePreset('custom'));
    assert.equal(h.current.activeBoardSize, 8);
    actSync(() => h.current.updateCustomBoardSize('5.5'));
    assert.equal(h.current.activeBoardSize, 5.5);
    assert.equal(h.current.customBoardSizeInput, '5.5');
    actSync(() => h.current.updateCustomBoardSize('12'));
    assert.equal(h.current.activeBoardSize, 8);
    assert.equal(
      h.current.customBoardSizeError,
      'Board size must be between 4 cm and 8 cm.'
    );
    actSync(() => h.current.updateCustomBoardSize('1'));
    assert.equal(h.current.activeBoardSize, 4);
    actSync(() => h.current.selectBoardSizePreset(6));
    assert.equal(h.current.activeBoardSize, 6);
    h.unmount();
  });

  test('custom board size ignores non-numeric input and allows clearing', () => {
    const h = mount();
    actSync(() => h.current.selectBoardSizePreset('custom'));
    actSync(() => h.current.updateCustomBoardSize('5'));
    for (const bad of ['abc', '1e1', '-3', '1.2.3', '.']) {
      actSync(() => h.current.updateCustomBoardSize(bad));
      assert.equal(h.current.customBoardSizeInput, '5');
    }
    actSync(() => h.current.updateCustomBoardSize('  '));
    assert.equal(h.current.customBoardSizeInput, '');
    assert.equal(h.current.customBoardSizeError, null);
    assert.equal(h.current.activeBoardSize, 5);
    h.unmount();
  });

  test('resolution and folder switches update independently', () => {
    const h = mount();
    actSync(() => h.current.setResolutionValue(4));
    actSync(() => h.current.setFolderEnabled(true));
    assert.equal(h.current.resolution, 4);
    assert.equal(h.current.folderEnabled, true);
    h.unmount();
  });
});

describe('the export form after a reload', () => {
  beforeEach(() => stubGlobal('sessionStorage', memoryStorage()));
  afterEach(restoreStubs);
  const stored = (form: unknown) => {
    sessionStorage.setItem('cv_export_form', JSON.stringify(form));
    const h = renderHook(useExportWizard);
    const w = h.current;
    h.unmount();
    return w;
  };

  test('keeps every choice', () => {
    const h = renderHook(useExportWizard);
    actSync(() => h.current.toggleFormat('svg'));
    actSync(() => h.current.toggleFormat('jpeg'));
    actSync(() => h.current.setResolutionValue(4));
    actSync(() => h.current.selectBoardSizePreset('custom'));
    actSync(() => h.current.updateCustomBoardSize('5.5'));
    actSync(() => h.current.updateFileNames('one, two'));
    actSync(() => h.current.setFolderEnabled(true));
    actSync(() => h.current.updateFolderName('album'));
    h.unmount();
    const again = renderHook(useExportWizard);
    const w = again.current;
    assert.deepEqual(w.selectedFormats, ['png', 'svg']);
    assert.deepEqual(
      [w.resolution, w.boardSizePreset, w.activeBoardSize],
      [4, 'custom', 5.5]
    );
    assert.deepEqual(
      [w.customBoardSizeInput, w.fileNamesInput, w.folderNameInput],
      ['5.5', 'one, two', 'album']
    );
    assert.equal(w.folderEnabled, true);
    again.unmount();
  });

  test('starts afresh for the next position', () => {
    sessionStorage.setItem('cv_export_form', '{"formats":["svg"]}');
    saveExportPageConfig({} as ExportPageConfig);
    assert.equal(sessionStorage.getItem('cv_export_form'), null);
  });

  test('ignores values it cannot use', () => {
    assert.deepEqual(stored([]).selectedFormats, ['jpeg', 'png']);
    assert.deepEqual(stored({ formats: ['gif'] }).selectedFormats, [
      'jpeg',
      'png'
    ]);
    const w = stored({
      formats: ['svg', 'png', 'gif'],
      resolution: 9,
      boardSize: 'custom',
      customSize: 90,
      fileNames: 'a/b',
      folderEnabled: 'yes',
      folderName: 7
    });
    assert.deepEqual(w.selectedFormats, ['png', 'svg']);
    assert.deepEqual([w.resolution, w.activeBoardSize], [2, 8]);
    assert.deepEqual(
      [w.fileNamesInput, w.folderEnabled, w.folderNameInput],
      ['ab', false, '']
    );
    assert.equal(
      stored({ formats: ['svg'], boardSize: 'custom' }).activeBoardSize,
      8
    );
  });
});

describe('export tab', () => {
  afterEach(() => {
    restoreStubs();
    location.search = '';
    location.pathname = '/';
    historyCalls.length = 0;
  });

  let kinds: string[] = [];
  const mount = () => {
    kinds = [];
    for (const kind of ['pushState', 'replaceState'] as const)
      stubProperty(browserWindow.history, kind, (...args: unknown[]) => {
        kinds.push(kind);
        historyCalls.push(args);
        location.search = new URL(String(args[2]), location.href).search;
      });
    stubGlobal('location', location);
    return renderHook(useExportTab);
  };

  test('defaults to the board style tab', () => {
    const h = mount();
    assert.equal(h.current[0], 'board-style');
    h.unmount();
  });

  test('starts on the tab named in the url', () => {
    location.search = '?tab=export-settings';
    const h = mount();
    assert.equal(h.current[0], 'export-settings');
    h.unmount();
  });

  test('selecting a tab updates state and replaces the url query', () => {
    location.pathname = '/export';
    location.search = '?x=1';
    const h = mount();
    actSync(() => h.current[1]('export-settings'));
    assert.equal(h.current[0], 'export-settings');
    assert.deepEqual(historyCalls, [
      [null, '', '/export?x=1&tab=export-settings']
    ]);
    assert.deepEqual(kinds, ['replaceState']);
    h.unmount();
  });

  test('follows the url when the user navigates back', () => {
    const h = mount();
    location.search = '?tab=export-settings';
    actSync(() => void browserWindow.dispatchEvent(new Event('popstate')));
    assert.equal(h.current[0], 'export-settings');
    h.unmount();
  });
});
