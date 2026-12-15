import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  test,
  type TestContext
} from 'node:test';
import { LATEX_MAX_POSITIONS } from '@chessviewer-org/chess-viewer';

import { useAddToBatch } from '@/components/features/Fen/hooks/useAddToBatch';
import { useFavoriteFen } from '@/components/features/Fen/hooks/useFavoriteFen';
import { useFenDraft } from '@/components/features/Fen/hooks/useFenDraft';
import { parseChangelog } from '@/pages/AboutPage/utils/parseChangelog';
import { useFenCarousel } from '@/pages/AdvancedFENInputPage/hooks/useFenCarousel';
import { useFenExport } from '@/pages/AdvancedFENInputPage/hooks/useFenExport';
import {
  MIN_FEN_SLOTS,
  useFenList
} from '@/pages/AdvancedFENInputPage/hooks/useFenList';
import {
  buildFenConfig,
  resolveFileName,
  uniqueName,
  withDefaults
} from '@/pages/AdvancedFENInputPage/utils/advancedExportHelpers';
import {
  applyToAll,
  clampBoardSize,
  settingsFrom,
  toPreset,
  validateBoardSize
} from '@/pages/AdvancedFENInputPage/utils/boardSettings';
import { parseSmartNaming } from '@/pages/AdvancedFENInputPage/utils/parseSmartNaming';
import { useExportTab } from '@/pages/ExportPage/hooks/useExportTab';
import { useExportWizard } from '@/pages/ExportPage/hooks/useExportWizard';
import { useCompositionFile } from '@/pages/FairyChessPage/hooks/useCompositionFile';
import { useProblemCollection } from '@/pages/FairyChessPage/hooks/useProblemCollection';
import { useCopyBoardImage } from '@/pages/HomePage/hooks/useCopyBoardImage';
import { useHomeBoardState } from '@/pages/HomePage/hooks/useHomeBoardState';
import {
  PAGE_SIZE,
  useDiagramList
} from '@/pages/LatexPage/components/DiagramNavigator/hooks/useDiagramList';
import {
  CLASS_OPTIONS,
  COLUMN_OPTIONS,
  FONT_OPTIONS,
  MODE_OPTIONS,
  PACKAGE_COPY,
  PAPER_OPTIONS,
  SIZE_OPTIONS
} from '@/pages/LatexPage/components/SettingsPanel/options';
import { useLatexProject } from '@/pages/LatexPage/hooks/useLatexProject';
import { useProjectPersistence } from '@/pages/LatexPage/hooks/useProjectPersistence';
import { useStudioFiles } from '@/pages/LatexPage/hooks/useStudioFiles';
import { readFenFromClipboard } from '@/pages/LatexPage/utils/clipboardFen';
import {
  type BuildResult,
  DEFAULT_SETTINGS,
  LATEX_STORAGE_KEY,
  type LatexProject
} from '@/pages/LatexPage/utils/latexProject';
import {
  createDefaultProject,
  createPosition
} from '@/pages/LatexPage/utils/latexProject';
import {
  applySharedFields,
  duplicatePosition,
  movePosition,
  patchPosition,
  patchSettings,
  removePosition,
  selectPosition
} from '@/pages/LatexPage/utils/projectEdits';
import {
  parseProjectFile,
  PROJECT_FILE_MAX_BYTES,
  serializeProject
} from '@/pages/LatexPage/utils/projectFile';
import {
  listProjects,
  readProject
} from '@/pages/LatexPage/utils/projectLibrary';
import {
  bytesForKeys,
  collectStoredValues,
  formatBytes,
  isBackupTooLarge,
  otherStoredBytes,
  parseBackup,
  restoreStoredValues,
  STORAGE_CATEGORIES,
  STORAGE_KEYS
} from '@/pages/SettingsPage/components/data/storageData';
import { EMPTY_FEN, STARTING_FEN } from '@/shared/constants';
import { BoardAppearanceProvider } from '@/shared/contexts/BoardAppearanceContext';
import { FENBatchProvider } from '@/shared/contexts/FENBatchContext';
import {
  DEFAULT_EXPORT_FILE_NAME,
  DEFAULT_EXPORT_FOLDER_NAME
} from '@/shared/utils/exportJobs';
import { exportState, resetExportState } from '@/shared/utils/exportState';
import {
  getFENValidationError,
  MAX_POSITION_LENGTH,
  validateFENDetailed
} from '@/shared/utils/fenParser';
import { LATEX_HANDOFF_KEY } from '@/shared/utils/latexHandoff';
import { popeyeProblems } from '@/shared/utils/popeyeTranslation';

import { actAsync, actSync, renderHook, renderHookWithin } from './support/dom';
import { installFakeIndexedDb } from './support/fakeIndexedDb';
import {
  captureConsole,
  restoreStubs,
  stubGlobal,
  stubProperty
} from './support/globals';
import {
  browserDocument,
  browserWindow,
  historyCalls,
  location,
  session,
  storage
} from './support/pagesEnv';

const SIZE_ERROR = 'Board size must be between 4cm and 8cm.';

describe('smart naming', () => {
  test('returns blank names for blank input and none for a zero count', () => {
    assert.deepEqual(parseSmartNaming('', 3), ['', '', '']);
    assert.deepEqual(parseSmartNaming('   ', 2), ['', '']);
    assert.deepEqual(parseSmartNaming('Game', 0), []);
  });

  test('numbers every position when there is no range token', () => {
    assert.deepEqual(parseSmartNaming(' Game ', 3), [
      'Game-1',
      'Game-2',
      'Game-3'
    ]);
    assert.deepEqual(parseSmartNaming('A, B', 2), ['A, B-1', 'A, B-2']);
  });

  test('numbers a range from one and numbers the uncovered slots by position', () => {
    assert.deepEqual(parseSmartNaming('Mate[2-3]', 4), [
      'Mate-1',
      'Mate-1',
      'Mate-2',
      'Mate-4'
    ]);
  });

  test('accepts reversed ranges and ranges that start at zero', () => {
    assert.deepEqual(parseSmartNaming('A[3-1]', 3), ['A-1', 'A-2', 'A-3']);
    assert.deepEqual(parseSmartNaming('A[0-2]', 2), ['A-1', 'A-2']);
  });

  test('clips a range at the position count', () => {
    assert.deepEqual(parseSmartNaming('A[2-9]', 3), ['A-1', 'A-1', 'A-2']);
    assert.deepEqual(parseSmartNaming('A[1-99999999999]', 2), ['A-1', 'A-2']);
  });

  test('later ranges overwrite earlier ones and the last base fills the gaps', () => {
    assert.deepEqual(parseSmartNaming('A[1-2], B[2-3]', 5), [
      'A-1',
      'B-1',
      'B-2',
      'B-4',
      'B-5'
    ]);
  });

  test('ignores tokens that are not ranges once a range exists', () => {
    assert.deepEqual(parseSmartNaming('loose, A[1-1], A[2', 2), ['A-1', 'A-2']);
  });

  test('treats a range without a base name as a plain name', () => {
    assert.deepEqual(parseSmartNaming(' [1-2]', 2), ['[1-2]-1', '[1-2]-2']);
  });
});

describe('advanced export helpers', () => {
  const chained = {
    fen: 'chained-fen',
    pieceStyle: 'merida',
    boardSize: 5,
    showCoords: false,
    showCoordinateBorder: false,
    showThinFrame: true,
    lightSquare: '#111111',
    darkSquare: '#222222',
    flipped: true,
    pieceImages: {},
    exportQuality: 3
  };

  test('uniqueName suffixes collisions case-insensitively and records the pick', () => {
    const used = new Set<string>();
    assert.equal(uniqueName('Mate', used), 'Mate');
    assert.equal(uniqueName('mate', used), 'mate-2');
    assert.equal(uniqueName('MATE', used), 'MATE-3');
    assert.deepEqual([...used], ['mate', 'mate-2', 'mate-3']);
  });

  test('uniqueName skips a suffix that is already taken by another name', () => {
    const used = new Set(['a', 'a-2']);
    assert.equal(uniqueName('a', used), 'a-3');
    assert.deepEqual([...used], ['a', 'a-2', 'a-3']);
  });

  test('resolveFileName prefers the saved name of an unchained position', () => {
    assert.equal(resolveFileName('Study', false, ['x-1'], 0), 'Study-1');
    assert.equal(resolveFileName('Study[1-1]', false, ['x-1'], 0), 'Study-1');
  });

  test('resolveFileName uses the parsed names when chained or unsaved', () => {
    assert.equal(resolveFileName('Study', true, ['p-1', 'p-2'], 1), 'p-2');
    assert.equal(resolveFileName(undefined, false, ['p-1', 'p-2'], 1), 'p-2');
    assert.equal(resolveFileName('', false, ['p-1', 'p-2'], 0), 'p-1');
  });

  test('resolveFileName strips forbidden characters and falls back by position', () => {
    assert.equal(resolveFileName('a/b', false, [], 0), 'ab-1');
    assert.equal(resolveFileName(undefined, false, [], 4), 'Position-5');
    assert.equal(resolveFileName(undefined, true, ['', 'x'], 0), 'Position-1');
    assert.equal(resolveFileName('CON[1-1]', false, [], 2), 'CON-1');
  });

  test('withDefaults resolves saved, then initial, then built-in values', () => {
    assert.deepEqual(withDefaults({}, {}), {
      pieceStyle: 'cburnett',
      boardSize: 8,
      exportQuality: 2,
      showCoords: true,
      showCoordinateBorder: true,
      showThinFrame: false,
      lightSquare: '#f0d9b5',
      darkSquare: '#b58863',
      isFlipped: false
    });
    assert.deepEqual(
      withDefaults(
        { boardSize: 0, showCoords: false, isFlipped: true },
        {
          boardSize: 6,
          showCoords: true,
          exportQuality: 4,
          lightSquare: '#fff'
        }
      ),
      {
        pieceStyle: 'cburnett',
        boardSize: 0,
        exportQuality: 4,
        showCoords: false,
        showCoordinateBorder: true,
        showThinFrame: false,
        lightSquare: '#fff',
        darkSquare: '#b58863',
        isFlipped: true
      }
    );
  });

  test('buildFenConfig reuses the chained config but swaps in the position', () => {
    assert.deepEqual(buildFenConfig('f', { boardSize: 4 }, {}, chained, true), {
      ...chained,
      fen: 'f'
    });
  });

  test('buildFenConfig builds an unchained config from the saved settings', () => {
    assert.deepEqual(
      buildFenConfig(
        'f',
        { boardSize: 4, isFlipped: true, lightSquare: '#abc' },
        { pieceStyle: 'merida' },
        chained,
        false
      ),
      {
        pieceStyle: 'merida',
        boardSize: 4,
        exportQuality: 2,
        showCoords: true,
        showCoordinateBorder: true,
        showThinFrame: false,
        lightSquare: '#abc',
        darkSquare: '#b58863',
        fen: 'f',
        flipped: true,
        pieceImages: {}
      }
    );
  });
});

describe('board settings helpers', () => {
  test('toPreset only recognises the three preset sizes', () => {
    assert.deepEqual([4, 6, 8, 5, 0, 8.5].map(toPreset), [
      4,
      6,
      8,
      'custom',
      'custom',
      'custom'
    ]);
  });

  test('clampBoardSize holds sizes inside four to eight', () => {
    assert.deepEqual(
      [-1, 3.99, 4, 6.5, 8, 8.01, 1e9].map(clampBoardSize),
      [4, 4, 4, 6.5, 8, 8, 8]
    );
  });

  test('applyToAll merges the snapshot over each position without mutating', () => {
    const settings = {
      a: { boardSize: 5, fileName: 'keep' },
      z: { boardSize: 7 }
    };
    const next = applyToAll(settings, ['a', 'b'], {
      boardSize: 6,
      showThinFrame: true
    });
    assert.deepEqual(next, {
      a: { boardSize: 6, fileName: 'keep', showThinFrame: true },
      b: { boardSize: 6, showThinFrame: true },
      z: { boardSize: 7 }
    });
    assert.deepEqual(settings, {
      a: { boardSize: 5, fileName: 'keep' },
      z: { boardSize: 7 }
    });
    assert.deepEqual(applyToAll(settings, [], { boardSize: 1 }), settings);
  });

  test('validateBoardSize reports non-numbers and out-of-range sizes', () => {
    assert.equal(validateBoardSize(''), null);
    assert.equal(validateBoardSize('   '), null);
    assert.equal(
      validateBoardSize('abc'),
      'Board size must be a valid number.'
    );
    assert.equal(
      validateBoardSize('Infinity'),
      'Board size must be a valid number.'
    );
    assert.equal(validateBoardSize('3.99'), SIZE_ERROR);
    assert.equal(validateBoardSize('8.01'), SIZE_ERROR);
    assert.equal(validateBoardSize('4'), null);
    assert.equal(validateBoardSize(' 8 '), null);
  });

  test('settingsFrom applies built-in defaults and the fallback formats', () => {
    assert.deepEqual(settingsFrom({}, {}, ['jpeg', 'png']), {
      pieceStyle: 'cburnett',
      boardSize: 8,
      boardSizePreset: 8,
      customBoardSizeInput: '8',
      exportQuality: 2,
      showCoords: true,
      showCoordinateBorder: true,
      showThinFrame: false,
      isFlipped: false,
      showCoordinates: true,
      selectedFormats: ['jpeg', 'png'],
      fileNamesInput: ''
    });
  });

  test('settingsFrom lets saved values beat the initial props', () => {
    assert.deepEqual(
      settingsFrom(
        {
          boardSize: 5,
          selectedFormats: ['svg'],
          fileName: '',
          showCoordinates: false,
          isFlipped: true
        },
        { fileName: 'initial', pieceStyle: 'merida' },
        ['png']
      ),
      {
        pieceStyle: 'merida',
        boardSize: 5,
        boardSizePreset: 'custom',
        customBoardSizeInput: '5',
        exportQuality: 2,
        showCoords: true,
        showCoordinateBorder: true,
        showThinFrame: false,
        isFlipped: true,
        showCoordinates: false,
        selectedFormats: ['svg'],
        fileNamesInput: ''
      }
    );
  });

  test('settingsFrom falls back when the saved formats are empty or the name is unset', () => {
    const result = settingsFrom(
      { selectedFormats: [] },
      { fileName: 'initial' },
      ['png']
    );
    assert.deepEqual(result.selectedFormats, ['png']);
    assert.equal(result.fileNamesInput, 'initial');
  });
});

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function projectOf(count: number, selected = 0) {
  const base = createDefaultProject();
  const positions = Array.from({ length: count }, (_, i) =>
    createPosition(`fen-${i}`, { caption: `c${i}`, author: 'A' })
  );
  return { ...base, positions, selectedId: positions[selected]!.id };
}

const ids = (project: { positions: { id: string }[] }) =>
  project.positions.map((p) => p.id);
const captions = (project: { positions: { caption: string }[] }) =>
  project.positions.map((p) => p.caption);

describe('latex project edits', () => {
  test('selectPosition changes the selection only to a known other position', () => {
    const project = projectOf(3);
    const [, second] = project.positions;
    assert.equal(selectPosition(project, 'missing'), project);
    assert.equal(selectPosition(project, project.selectedId), project);
    assert.deepEqual(selectPosition(project, second!.id), {
      ...project,
      selectedId: second!.id
    });
  });

  test('patchPosition returns the same project for unknown ids and no-op patches', () => {
    const project = projectOf(2);
    const first = project.positions[0]!;
    assert.equal(patchPosition(project, 'missing', { author: 'X' }), project);
    assert.equal(patchPosition(project, first.id, { author: 'A' }), project);
    assert.equal(patchPosition(project, first.id, {}), project);
    assert.equal(patchPosition(project, first.id, { id: 'other' }), project);
  });

  test('patchPosition updates one position, keeps its id and the others by reference', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    const next = patchPosition(project, b!.id, { id: 'evil', author: 'New' });
    assert.deepEqual(next.positions, [a, { ...b, author: 'New' }, c]);
    assert.equal(next.positions[0], a);
    assert.equal(next.positions[2], c);
    assert.equal(project.positions[1]!.author, 'A');
  });

  test('patchSettings only produces a new project when a value differs', () => {
    const project = projectOf(1);
    assert.equal(patchSettings(project, {}), project);
    assert.equal(
      patchSettings(project, { latexPackage: project.settings.latexPackage }),
      project
    );
    assert.deepEqual(patchSettings(project, { columns: 3 }).settings, {
      ...project.settings,
      columns: 3
    });
  });

  test('duplicatePosition inserts a copy after the source and selects it', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    const next = duplicatePosition(project, b!.id);
    assert.equal(next.positions.length, 4);
    const copy = next.positions[2]!;
    assert.deepEqual({ ...copy, id: b!.id }, b);
    assert.notEqual(copy.id, b!.id);
    assert.deepEqual(
      next.positions.filter((p) => p !== copy),
      [a, b, c]
    );
    assert.equal(next.selectedId, copy.id);
  });

  test('duplicatePosition ignores unknown ids and a full project', () => {
    const project = projectOf(2);
    assert.equal(duplicatePosition(project, 'missing'), project);
    const full = projectOf(LATEX_MAX_POSITIONS);
    assert.equal(duplicatePosition(full, full.positions[0]!.id), full);
    const almost = projectOf(LATEX_MAX_POSITIONS - 1);
    assert.equal(
      duplicatePosition(almost, almost.positions[0]!.id).positions.length,
      LATEX_MAX_POSITIONS
    );
  });

  test('removePosition moves the selection to the neighbour at the same index', () => {
    const project = projectOf(3, 1);
    const [a, , c] = project.positions;
    const next = removePosition(project, project.selectedId);
    assert.deepEqual(ids(next), [a!.id, c!.id]);
    assert.equal(next.selectedId, c!.id);
  });

  test('removePosition selects the previous position when the last one goes', () => {
    const project = projectOf(3, 2);
    const next = removePosition(project, project.selectedId);
    assert.equal(next.selectedId, project.positions[1]!.id);
    assert.equal(next.positions.length, 2);
  });

  test('removePosition keeps the selection when another position is removed', () => {
    const project = projectOf(3, 2);
    const next = removePosition(project, project.positions[0]!.id);
    assert.equal(next.selectedId, project.selectedId);
    assert.deepEqual(captions(next), ['c1', 'c2']);
  });

  test('removePosition ignores unknown ids', () => {
    const project = projectOf(2);
    assert.equal(removePosition(project, 'missing'), project);
  });

  test('removePosition on the only position leaves an empty project with the same settings', () => {
    const project = patchSettings(projectOf(1), { columns: 3 });
    const next = removePosition(project, project.selectedId);
    assert.deepEqual(next.settings, project.settings);
    assert.deepEqual(next.positions, []);
    assert.equal(next.selectedId, '');
  });

  test('movePosition swaps neighbours and refuses to leave the list', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    assert.deepEqual(ids(movePosition(project, a!.id, 1)), [
      b!.id,
      a!.id,
      c!.id
    ]);
    assert.deepEqual(ids(movePosition(project, c!.id, -1)), [
      a!.id,
      c!.id,
      b!.id
    ]);
    assert.equal(movePosition(project, a!.id, -1), project);
    assert.equal(movePosition(project, c!.id, 1), project);
    assert.equal(movePosition(project, 'missing', 1), project);
    assert.equal(
      movePosition(projectOf(1), projectOf(1).positions[0]!.id, 1).positions
        .length,
      1
    );
  });

  test('applySharedFields rewrites only positions that differ', () => {
    const project = projectOf(3);
    const [a, b, c] = project.positions;
    const mixed = patchPosition(project, b!.id, { author: 'B' });
    const next = applySharedFields(mixed, { author: 'A', award: '1st' });
    assert.deepEqual(
      next.positions.map((p) => [p.author, p.award]),
      [
        ['A', '1st'],
        ['A', '1st'],
        ['A', '1st']
      ]
    );
    assert.deepEqual(ids(next), [a!.id, mixed.positions[1]!.id, c!.id]);
    assert.equal(applySharedFields(next, { author: 'A', award: '1st' }), next);
    assert.equal(applySharedFields(project, {}), project);
  });

  test('applySharedFields keeps unchanged positions by reference', () => {
    const base = projectOf(2);
    const first = patchPosition(base, base.positions[0]!.id, { event: 'E' });
    const next = applySharedFields(first, { event: 'E' });
    assert.notEqual(next, first);
    assert.equal(next.positions[0], first.positions[0]);
    assert.notEqual(next.positions[1], first.positions[1]);
    assert.deepEqual(
      next.positions.map((p) => p.event),
      ['E', 'E']
    );
    assert.equal(applySharedFields(next, { event: 'E' }), next);
  });
});

describe('clipboard fen', () => {
  afterEach(restoreStubs);

  const clipboard = (readText: () => Promise<string>) =>
    stubGlobal('navigator', { clipboard: { readText } });

  test('returns the trimmed text when it is a usable fen', async () => {
    clipboard(async () => `  ${START}\n`);
    assert.deepEqual(await readFenFromClipboard(), { ok: true, fen: START });
  });

  test('rejects clipboard text that is not a fen', async () => {
    const invalid = {
      ok: false,
      reason: 'The clipboard does not contain a valid FEN.'
    };
    for (const text of ['', '   ', 'hello world', '8/8/8/8 w - - 0 1']) {
      clipboard(async () => text);
      assert.deepEqual(await readFenFromClipboard(), invalid);
    }
  });

  test('reports a blocked clipboard when reading rejects or is unavailable', async () => {
    const blocked = {
      ok: false,
      reason: 'The browser blocked access to the clipboard.'
    };
    clipboard(() => Promise.reject(new Error('NotAllowedError')));
    assert.deepEqual(await readFenFromClipboard(), blocked);
    stubGlobal('navigator', {});
    assert.deepEqual(await readFenFromClipboard(), blocked);
  });
});

describe('latex settings options', () => {
  test('lists every package, mode and board size with its label', () => {
    assert.deepEqual(Object.keys(PACKAGE_COPY), [
      'diagram',
      'chessboard',
      'skak'
    ]);
    assert.deepEqual(
      MODE_OPTIONS.map((o) => [o.value, o.label]),
      [
        ['document', 'Document'],
        ['snippet', 'Snippet'],
        ['standalone', 'Figure']
      ]
    );
    assert.deepEqual(
      SIZE_OPTIONS.map((o) => o.value),
      ['tiny', 'small', 'normal', 'large']
    );
  });

  test('derives the numeric and text option lists from the shared ranges', () => {
    assert.deepEqual(COLUMN_OPTIONS, [
      { value: 1, label: '1' },
      { value: 2, label: '2' },
      { value: 3, label: '3' },
      { value: 4, label: '4' }
    ]);
    assert.deepEqual(CLASS_OPTIONS, [
      { value: 'article', label: 'Article' },
      { value: 'report', label: 'Report' },
      { value: 'book', label: 'Book' }
    ]);
    assert.deepEqual(PAPER_OPTIONS, [
      { value: 'a4', label: 'A4' },
      { value: 'a5', label: 'A5' },
      { value: 'letter', label: 'Letter' }
    ]);
    assert.deepEqual(FONT_OPTIONS, [
      { value: 10, label: '10 pt' },
      { value: 11, label: '11 pt' },
      { value: 12, label: '12 pt' }
    ]);
  });
});

describe('changelog parsing', () => {
  const sample = [
    '# Changelog',
    'preamble that is ignored',
    '## November 2026',
    'First note line',
    '---',
    'second note line',
    '### Features',
    '- **ui:** add thing ([abc1234](https://x/commit/abc1234)), closes [#12](https://x/issues/12)',
    '- plain entry',
    'trailing prose in a group is dropped',
    '### Bug Fixes',
    '- fix ([#9999999](https://x/commit/9999999))',
    '## January 2025',
    '### Reverts',
    '- undo',
    '## December 2026',
    '### Performance Improvements',
    '- faster'
  ].join('\n');

  test('groups months by year with the newest year first', () => {
    const years = parseChangelog(sample);
    assert.deepEqual(
      years.map((y) => [y.year, y.months.map((m) => m.title)]),
      [
        [2026, ['November 2026', 'December 2026']],
        [2025, ['January 2025']]
      ]
    );
  });

  test('parses scope, hash, commit link, closed issue and plain entries', () => {
    const [november] = parseChangelog(sample)[0]!.months;
    assert.deepEqual(november, {
      title: 'November 2026',
      year: 2026,
      note: 'First note line second note line',
      groups: [
        {
          category: 'Features',
          entries: [
            {
              scope: 'ui',
              text: 'add thing',
              hash: 'abc1234',
              commitUrl: 'https://x/commit/abc1234',
              issueNumber: '12',
              issueUrl: 'https://x/issues/12'
            },
            {
              scope: null,
              text: 'plain entry',
              hash: null,
              commitUrl: null,
              issueNumber: null,
              issueUrl: null
            }
          ]
        },
        {
          category: 'Bug Fixes',
          entries: [
            {
              scope: null,
              text: 'fix',
              hash: '9999999',
              commitUrl: 'https://x/commit/9999999',
              issueNumber: null,
              issueUrl: null
            }
          ]
        }
      ]
    });
  });

  test('returns nothing for empty text and text without a month heading', () => {
    assert.deepEqual(parseChangelog(''), []);
    assert.deepEqual(parseChangelog('### Features\n- orphan\nplain'), []);
  });

  test('ignores malformed month headings and folds ungrouped lines into the month note', () => {
    const years = parseChangelog(
      [
        '## Nov 26',
        '## November 20266x',
        '## Novembre 2026 extra',
        '## March 2026',
        '- entry before any category',
        '### Chores',
        '- entry under an unknown category',
        '###',
        '- ###'
      ].join('\n')
    );
    assert.deepEqual(years, [
      {
        year: 2026,
        months: [
          {
            title: 'March 2026',
            year: 2026,
            groups: [],
            note: '- entry before any category ### Chores - entry under an unknown category ### - ###'
          }
        ]
      }
    ]);
  });

  test('keeps hash-like text that is not a seven character commit link as text', () => {
    const years = parseChangelog(
      '## May 2026\n### Features\n- fix ([abc12](https://x/c)) ([zzzzzzz](https://x/c))'
    );
    assert.deepEqual(years[0]?.months[0]?.groups[0]?.entries, [
      {
        scope: null,
        text: 'fix ([abc12](https://x/c)) ([zzzzzzz](https://x/c))',
        hash: null,
        commitUrl: null,
        issueNumber: null,
        issueUrl: null
      }
    ]);
  });

  test('handles windows line endings and an empty note', () => {
    const [month] = parseChangelog(
      '## May 2026\r\n   \r\n### Bug Fixes\r\n- one  \r\n'
    )[0]!.months;
    assert.equal(month!.note, null);
    assert.deepEqual(
      month!.groups[0]!.entries.map((e) => e.text),
      ['one']
    );
  });

  test('merges repeated months of one year in document order', () => {
    const years = parseChangelog('## May 2026\n## May 2026\n## April 2026');
    assert.deepEqual(
      years.map((y) => y.months.map((m) => m.title)),
      [['May 2026', 'May 2026', 'April 2026']]
    );
  });
});

describe('storage data', () => {
  afterEach(() => storage.clear());

  test('lists every stored key exactly once', () => {
    assert.equal(STORAGE_KEYS.length, new Set(STORAGE_KEYS).size);
    assert.deepEqual(
      STORAGE_CATEGORIES.map((c) => c.id),
      ['board', 'history', 'themes']
    );
  });

  test('other stored bytes count every key outside the known categories', () => {
    storage.clear();
    storage.setItem('chess-fen', 'known');
    assert.equal(otherStoredBytes(), 0);
    storage.setItem('ab', 'cde');
    storage.setItem('xyz', '');
    assert.equal(otherStoredBytes(), 8);
    storage.clear();
  });

  test('formatBytes switches units at the 1024 boundaries', () => {
    assert.deepEqual(
      [0, 1023, 1024, 1536, 1048575, 1048576, 5 * 1048576].map(formatBytes),
      ['0 B', '1023 B', '1.0 KB', '1.5 KB', '1024.0 KB', '1.0 MB', '5.0 MB']
    );
  });

  test('bytesForKeys counts key and value length of stored keys only', () => {
    storage.setItem('chess-fen', 'abcd');
    storage.setItem('chess-flipped', 'true');
    assert.equal(
      bytesForKeys(['chess-fen', 'chess-flipped', 'absent']),
      9 + 4 + 13 + 4
    );
    assert.equal(bytesForKeys([]), 0);
  });

  test('collectStoredValues returns only known keys that are present', () => {
    storage.setItem('chess-fen', 'x');
    storage.setItem('custom-theme-presets', '[]');
    storage.setItem('unrelated', 'secret');
    assert.deepEqual(collectStoredValues(), {
      'chess-fen': 'x',
      'custom-theme-presets': '[]'
    });
  });

  test('parseBackup accepts only JSON objects', () => {
    assert.deepEqual(parseBackup('{"a":1}'), { a: 1 });
    for (const text of ['', 'nope', '[]', '[1]', '42', '"s"', 'null', '{']) {
      assert.equal(parseBackup(text), null);
    }
  });

  test('restoreStoredValues restores known string values and normalises JSON', () => {
    restoreStoredValues({
      'chess-board-size': ' 6 ',
      'chess-fen': 'rnbqkbnr w',
      'chess-flipped': 'null',
      'custom-theme-presets': '[ 1 , 2 ]'
    });
    assert.deepEqual(collectStoredValues(), {
      'chess-board-size': '6',
      'chess-fen': 'rnbqkbnr w',
      'chess-flipped': 'null',
      'custom-theme-presets': '[1,2]'
    });
  });

  test('restoreStoredValues skips unknown keys, non-strings and oversized values', () => {
    restoreStoredValues({
      'evil-key': 'x',
      'chess-board-size': 6,
      'chess-flipped': { a: 1 },
      'chess-fen': 'x'.repeat(1_000_001),
      'chess-file-name': 'x'.repeat(1_000_000),
      __proto__: { 'chess-piece-style': 'inherited' }
    });
    assert.deepEqual(collectStoredValues(), {
      'chess-file-name': 'x'.repeat(1_000_000)
    });
    assert.equal(storage.getItem('evil-key'), null);
  });

  test('isBackupTooLarge compares against 64 MiB', () => {
    const file = (size: number) => ({ size }) as File;
    assert.equal(isBackupTooLarge(file(64 * 1024 * 1024)), false);
    assert.equal(isBackupTooLarge(file(64 * 1024 * 1024 + 1)), true);
  });
});

const OTHER = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
const THIRD = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

class FakeElement extends EventTarget {
  constructor(
    readonly tagName = 'DIV',
    readonly isContentEditable = false,
    private readonly ancestors: readonly string[] = []
  ) {
    super();
  }

  closest(selector: string) {
    return this.ancestors.includes(selector) ? this : null;
  }
}

function installElements() {
  stubGlobal('Element', FakeElement);
  stubGlobal('HTMLElement', FakeElement);
}

function press(key: string, target?: EventTarget) {
  const event = new Event('keydown', { cancelable: true });
  Object.defineProperty(event, 'key', { value: key });
  if (target) Object.defineProperty(event, 'target', { value: target });
  browserWindow.dispatchEvent(event);
  return event;
}

describe('fen carousel', () => {
  afterEach(restoreStubs);

  const mount = (count: number, onEscape = () => {}) => {
    installElements();
    return renderHook(
      (p: { count: number; onEscape: () => void }) =>
        useFenCarousel(p.count, p.onEscape),
      { count, onEscape }
    );
  };

  test('starts on the first position, paused, with the default interval', () => {
    const h = mount(3);
    const c = h.current;
    assert.deepEqual(
      [c.currentIndex, c.isPlaying, c.intervalTime, c.showIntervalMenu],
      [0, false, 3, false]
    );
    h.unmount();
  });

  test('next and previous wrap around both ends', () => {
    const h = mount(3);
    const seen: number[] = [];
    for (const move of [
      'previous',
      'previous',
      'next',
      'next',
      'next'
    ] as const) {
      actSync(() => h.current[move]());
      seen.push(h.current.currentIndex);
    }
    assert.deepEqual(seen, [2, 1, 2, 0, 1]);
    h.unmount();
  });

  test('stepping does nothing without positions', () => {
    const h = mount(0);
    actSync(() => h.current.next());
    actSync(() => h.current.previous());
    assert.equal(h.current.currentIndex, 0);
    h.unmount();
  });

  test('a stale index beyond a shrunken list wraps back into range', () => {
    const h = mount(5);
    actSync(() => h.current.setCurrentIndex(4));
    h.rerender({ count: 2, onEscape: () => {} });
    assert.equal(h.current.currentIndex, 4);
    actSync(() => h.current.next());
    assert.equal(h.current.currentIndex, 1);
    actSync(() => h.current.setCurrentIndex(4));
    actSync(() => h.current.previous());
    assert.equal(h.current.currentIndex, 1);
    h.unmount();
  });

  test('arrow keys step and escape calls the handler even when empty', () => {
    let escapes = 0;
    const h = mount(3, () => escapes++);
    actSync(() => void press('ArrowRight'));
    actSync(() => void press('ArrowRight'));
    actSync(() => void press('ArrowLeft'));
    assert.equal(h.current.currentIndex, 1);
    actSync(() => void press('Escape'));
    assert.equal(escapes, 1);
    h.rerender({ count: 0, onEscape: () => escapes++ });
    actSync(() => void press('ArrowRight'));
    actSync(() => void press('Escape'));
    assert.equal(h.current.currentIndex, 1);
    assert.equal(escapes, 2);
    h.unmount();
  });

  test('space toggles play and prevents the default action', () => {
    const h = mount(3);
    let event!: Event;
    actSync(() => {
      event = press(' ');
    });
    assert.equal(event.defaultPrevented, true);
    assert.equal(h.current.isPlaying, true);
    actSync(() => void press(' '));
    assert.equal(h.current.isPlaying, false);
    actSync(() => void press('x'));
    assert.equal(h.current.isPlaying, false);
    h.unmount();
  });

  test('space on a button or link is left to the control', () => {
    const h = mount(3);
    const button = new FakeElement('BUTTON', false, ['button, a']);
    let event!: Event;
    actSync(() => {
      event = press(' ', button);
    });
    assert.equal(event.defaultPrevented, false);
    assert.equal(h.current.isPlaying, false);
    h.unmount();
  });

  test('keys typed into inputs, editable regions and dialogs are ignored', () => {
    let escapes = 0;
    const h = mount(3, () => escapes++);
    const targets = [
      new FakeElement('INPUT'),
      new FakeElement('TEXTAREA'),
      new FakeElement('SELECT'),
      new FakeElement('DIV', true),
      new FakeElement('DIV', false, [
        '[role="dialog"],[role="listbox"],[role="menu"]'
      ])
    ];
    for (const target of targets) {
      actSync(() => void press('ArrowRight', target));
      actSync(() => void press('Escape', target));
    }
    assert.equal(h.current.currentIndex, 0);
    assert.equal(escapes, 0);
    h.unmount();
  });

  test('already handled key events are ignored', () => {
    const h = mount(3);
    const event = new Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value: 'ArrowRight' });
    event.preventDefault();
    actSync(() => void browserWindow.dispatchEvent(event));
    assert.equal(h.current.currentIndex, 0);
    h.unmount();
  });

  test('the key listener is removed on unmount', () => {
    let escapes = 0;
    const h = mount(3, () => escapes++);
    h.unmount();
    press('Escape');
    assert.equal(escapes, 0);
  });

  test('autoplay advances on the chosen interval and stops when paused', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const h = mount(3);
    actSync(() => h.current.togglePlay());
    t.mock.timers.tick(2999);
    assert.equal(h.current.currentIndex, 0);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.currentIndex, 1);
    actSync(() => h.current.toggleIntervalMenu());
    assert.equal(h.current.showIntervalMenu, true);
    actSync(() => h.current.selectInterval(1));
    assert.equal(h.current.showIntervalMenu, false);
    assert.equal(h.current.intervalTime, 1);
    actSync(() => t.mock.timers.tick(1000));
    assert.equal(h.current.currentIndex, 2);
    actSync(() => h.current.togglePlay());
    actSync(() => t.mock.timers.tick(5000));
    assert.equal(h.current.currentIndex, 2);
    h.unmount();
  });

  test('autoplay stops when the list empties and on unmount', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const h = mount(3);
    actSync(() => h.current.togglePlay());
    h.rerender({ count: 0, onEscape: () => {} });
    actSync(() => t.mock.timers.tick(10000));
    assert.equal(h.current.currentIndex, 0);
    h.rerender({ count: 3, onEscape: () => {} });
    h.unmount();
    t.mock.timers.tick(10000);
    assert.equal(h.current.currentIndex, 0);
  });
});

describe('fen list', () => {
  afterEach(() => {
    restoreStubs();
    storage.clear();
  });

  const seed = (fens: unknown) =>
    storage.setItem('fenBatchList', JSON.stringify(fens));
  const mount = () => renderHookWithin(FENBatchProvider, useFenList);
  const stored = () => storage.getItem('fenBatchList');

  test('pads to three slots and offers one more once every slot is filled', () => {
    let h = mount();
    assert.deepEqual(h.current.fens, ['', '', '']);
    h.unmount();
    seed([START]);
    h = mount();
    assert.deepEqual(h.current.fens, [START, '', '']);
    h.unmount();
    seed([START, OTHER, THIRD]);
    h = mount();
    assert.deepEqual(h.current.fens, [START, OTHER, THIRD, '']);
    assert.equal(MIN_FEN_SLOTS, 3);
    h.unmount();
  });

  test('does not offer an eleventh slot', () => {
    seed(Array.from({ length: 10 }, (_, i) => `x${i}`));
    const h = mount();
    assert.equal(h.current.fens.length, 10);
    h.unmount();
  });

  test('drops non-string stored entries and truncates oversized ones', () => {
    seed([START, 42, null, 'y'.repeat(MAX_POSITION_LENGTH + 50)]);
    const h = mount();
    assert.deepEqual(h.current.batchList.length, 2);
    assert.deepEqual(h.current.fens, [
      START,
      'y'.repeat(MAX_POSITION_LENGTH),
      ''
    ]);
    h.unmount();
  });

  test('separates valid positions from errors by slot', () => {
    seed([START, 'garbage', '  ', OTHER]);
    const h = mount();
    assert.deepEqual(h.current.validFens, [START, OTHER]);
    assert.deepEqual(h.current.fenErrors, {
      1: getFENValidationError('garbage')
    });
    assert.equal(typeof h.current.fenErrors[1], 'string');
    h.unmount();
  });

  test('updateFen replaces an existing slot and appends from an empty one', () => {
    seed([START]);
    const h = mount();
    actSync(() => h.current.updateFen(0, OTHER));
    assert.deepEqual(h.current.batchList, [OTHER]);
    actSync(() => h.current.updateFen(1, `  ${START}  `));
    assert.deepEqual(h.current.batchList, [OTHER, START]);
    actSync(() => h.current.updateFen(5, '   '));
    assert.deepEqual(h.current.batchList, [OTHER, START]);
    actSync(() => h.current.updateFen(0, ''));
    assert.deepEqual(h.current.batchList, ['', START]);
    assert.equal(stored(), JSON.stringify(['', START]));
    h.unmount();
  });

  test('updateFen truncates input to the maximum length', () => {
    seed([START]);
    const h = mount();
    actSync(() => h.current.updateFen(0, 'z'.repeat(MAX_POSITION_LENGTH + 5)));
    assert.deepEqual(h.current.batchList, ['z'.repeat(MAX_POSITION_LENGTH)]);
    h.unmount();
  });

  test('updateFen refuses duplicates, warns, and clears the warning after three seconds', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    seed([START, OTHER]);
    const h = mount();
    actSync(() => h.current.updateFen(1, `${START} `));
    assert.deepEqual(h.current.batchList, [START, OTHER]);
    assert.equal(h.current.duplicateWarning, 1);
    actSync(() => t.mock.timers.tick(2999));
    assert.equal(h.current.duplicateWarning, 1);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.duplicateWarning, null);
    actSync(() => h.current.updateFen(1, OTHER));
    assert.equal(h.current.duplicateWarning, null);
    h.unmount();
  });

  test('updateFen cannot grow the list past ten entries', () => {
    seed(Array.from({ length: 10 }, (_, i) => `x${i}`));
    const h = mount();
    actSync(() => h.current.updateFen(10, START));
    assert.equal(h.current.batchList.length, 10);
    h.unmount();
  });

  test('removeFen ignores out-of-range slots and forgets the favorite of the removed fen', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    seed([START, OTHER]);
    const h = mount();
    actSync(() => h.current.toggleFavorite(START));
    actSync(() => h.current.toggleFavorite(OTHER));
    assert.deepEqual(h.current.favorites, { [START]: true, [OTHER]: true });
    actSync(() => h.current.removeFen(2));
    actSync(() => h.current.removeFen(9));
    assert.deepEqual(h.current.batchList, [START, OTHER]);
    actSync(() => h.current.removeFen(0));
    assert.deepEqual(h.current.batchList, [OTHER]);
    assert.deepEqual(h.current.favorites, { [OTHER]: true });
    actSync(() => t.mock.timers.tick(300));
    assert.equal(
      storage.getItem('advancedFENFavorites'),
      JSON.stringify({ [OTHER]: true })
    );
    h.unmount();
  });

  test('toggleFavorite flips valid fens and ignores invalid ones', () => {
    const h = mount();
    actSync(() => h.current.toggleFavorite('not a fen'));
    assert.deepEqual(h.current.favorites, {});
    actSync(() => h.current.toggleFavorite(START));
    assert.deepEqual(h.current.favorites, { [START]: true });
    actSync(() => h.current.toggleFavorite(START));
    assert.deepEqual(h.current.favorites, { [START]: false });
    h.unmount();
  });

  test('pasteFen trims the clipboard text into the slot and flags it for two seconds', async (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    stubGlobal('navigator', {
      clipboard: { readText: async () => `  ${OTHER}\n` }
    });
    const h = mount();
    await actAsync(() => h.current.pasteFen(0));
    assert.deepEqual(h.current.batchList, [OTHER]);
    assert.equal(h.current.pastedIndex, 0);
    actSync(() => t.mock.timers.tick(1999));
    assert.equal(h.current.pastedIndex, 0);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(h.current.pastedIndex, null);
    h.unmount();
  });

  test('pasteFen does nothing for an empty clipboard', async () => {
    stubGlobal('navigator', { clipboard: { readText: async () => '  ' } });
    const h = mount();
    await actAsync(() => h.current.pasteFen(0));
    assert.deepEqual(h.current.batchList, []);
    assert.equal(h.current.pastedIndex, null);
    h.unmount();
  });

  test('pasteFen logs a denied clipboard and leaves the list alone', async (t: TestContext) => {
    const errors = captureConsole(t, 'error');
    stubGlobal('navigator', {
      clipboard: { readText: () => Promise.reject(new Error('denied')) }
    });
    const h = mount();
    await actAsync(() => h.current.pasteFen(0));
    assert.deepEqual(h.current.batchList, []);
    assert.equal(h.current.pastedIndex, null);
    assert.deepEqual(errors(), ['Clipboard read failed Error: denied']);
    h.unmount();
  });
});

describe('add to batch', () => {
  afterEach(() => storage.clear());

  const messages: Array<[string, string]> = [];
  const notify = (message: string, type: string) => {
    messages.push([message, type]);
  };

  const mount = (fen: string, handler: typeof notify | undefined = notify) => {
    messages.length = 0;
    return renderHookWithin(FENBatchProvider, () =>
      useAddToBatch(fen, handler as never)
    );
  };

  test('reports an empty fen', () => {
    const h = mount('   ');
    assert.equal(h.current.inBatch, false);
    h.current.toggle();
    assert.deepEqual(messages, [['FEN is empty', 'error']]);
    h.unmount();
  });

  test('an empty fen is not in a batch holding a blank slot', () => {
    storage.setItem('fenBatchList', JSON.stringify(['']));
    const h = mount('   ');
    assert.equal(h.current.inBatch, false);
    h.unmount();
  });

  test('rejects an invalid fen without touching the batch', () => {
    const h = mount('nonsense');
    h.current.toggle();
    assert.deepEqual(messages, [
      ['Invalid FEN - cannot add to batch', 'error']
    ]);
    assert.equal(storage.getItem('fenBatchList'), null);
    assert.equal(h.current.inBatch, false);
    h.unmount();
  });

  test('toggling adds then removes the fen without any notification', () => {
    const h = mount(` ${START} `);
    assert.equal(h.current.inBatch, false);
    actSync(() => h.current.toggle());
    assert.equal(h.current.inBatch, true);
    assert.equal(storage.getItem('fenBatchList'), JSON.stringify([START]));
    actSync(() => h.current.toggle());
    assert.equal(h.current.inBatch, false);
    assert.equal(storage.getItem('fenBatchList'), null);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('toggling a stored fen removes only that entry', () => {
    storage.setItem(
      'fenBatchList',
      JSON.stringify(['first', ` ${START} `, 'last'])
    );
    const h = mount(START);
    assert.equal(h.current.inBatch, true);
    actSync(() => h.current.toggle());
    assert.equal(
      storage.getItem('fenBatchList'),
      JSON.stringify(['first', 'last'])
    );
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('reports the limit when ten fens are already stored', () => {
    storage.setItem(
      'fenBatchList',
      JSON.stringify(Array.from({ length: 10 }, (_, i) => `x${i}`))
    );
    const h = mount(START);
    actSync(() => h.current.toggle());
    assert.deepEqual(messages, [['Maximum limit of 10 FENs reached', 'error']]);
    assert.equal(h.current.inBatch, false);
    h.unmount();
  });

  test('works without a notification handler', () => {
    const h = mount(START, undefined);
    actSync(() => h.current.toggle());
    assert.equal(storage.getItem('fenBatchList'), JSON.stringify([START]));
    h.unmount();
  });
});

describe('favorite fen', () => {
  afterEach(() => {
    restoreStubs();
    storage.clear();
  });

  const messages: Array<[string, string]> = [];
  const mount = (fen: string) => {
    messages.length = 0;
    return renderHook(
      (p: { fen: string }) =>
        useFavoriteFen({
          fen: p.fen,
          onNotification: (m, t) => messages.push([m, t])
        }),
      { fen }
    );
  };

  test('reads the favorite flag for the current fen and follows fen changes', () => {
    storage.setItem('favoriteFens', JSON.stringify({ [START]: true }));
    const h = mount(START);
    assert.equal(h.current.isFavorite, true);
    h.rerender({ fen: OTHER });
    assert.equal(h.current.isFavorite, false);
    h.rerender({ fen: START });
    assert.equal(h.current.isFavorite, true);
    h.unmount();
  });

  test('treats corrupt or non-object stored favorites as empty', () => {
    for (const raw of ['{', '"text"', '5', 'null']) {
      storage.setItem('favoriteFens', raw);
      const h = mount(START);
      assert.equal(h.current.isFavorite, false);
      h.unmount();
    }
  });

  test('rejects empty and invalid fens', () => {
    const h = mount(START);
    actSync(() => h.current.toggleFavorite('  '));
    actSync(() => h.current.toggleFavorite('bad'));
    assert.deepEqual(messages, [
      ['FEN is empty', 'error'],
      ['Invalid FEN - cannot favorite', 'error']
    ]);
    assert.equal(storage.getItem('favoriteFens'), null);
    h.unmount();
  });

  test('adds then removes a favorite and persists the trimmed fen', () => {
    const h = mount(START);
    actSync(() => h.current.toggleFavorite(`  ${START} `));
    assert.equal(h.current.isFavorite, true);
    assert.equal(
      storage.getItem('favoriteFens'),
      JSON.stringify({ [START]: true })
    );
    actSync(() => h.current.toggleFavorite(START));
    assert.equal(h.current.isFavorite, false);
    assert.equal(storage.getItem('favoriteFens'), '{}');
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('keeps other favorites when toggling one', () => {
    storage.setItem('favoriteFens', JSON.stringify({ [OTHER]: true }));
    const h = mount(START);
    actSync(() => h.current.toggleFavorite(START));
    assert.equal(
      storage.getItem('favoriteFens'),
      JSON.stringify({ [OTHER]: true, [START]: true })
    );
    h.unmount();
  });

  test('reports a storage failure and keeps the previous state', () => {
    const h = mount(START);
    stubProperty(storage, 'setItem', () => {
      throw new Error('quota');
    });
    actSync(() => h.current.toggleFavorite(START));
    assert.equal(h.current.isFavorite, false);
    assert.deepEqual(messages, [['Failed to update favorites', 'error']]);
    h.unmount();
  });
});

describe('fen draft', () => {
  const mount = (fen: string, onBlur?: () => void) => {
    const changes: string[] = [];
    const h = renderHook(
      (p: { fen: string }) =>
        useFenDraft(p.fen, (f) => changes.push(f), onBlur),
      { fen }
    );
    return { h, changes };
  };

  test('commits valid edits immediately and does not re-emit them after validation', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h, changes } = mount(START);
    actSync(() => h.current.setDraft(`  ${OTHER} `));
    assert.equal(h.current.localFen, `  ${OTHER} `);
    assert.deepEqual(changes, [OTHER]);
    actSync(() => t.mock.timers.tick(300));
    assert.deepEqual(changes, [OTHER]);
    assert.equal(h.current.fenError, null);
    h.unmount();
  });

  test('keeps invalid and blank edits local and reports the error after the debounce', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { h, changes } = mount(START);
    actSync(() => h.current.setDraft('8/8 bad'));
    actSync(() => h.current.setDraft('   '));
    assert.deepEqual(changes, []);
    actSync(() => h.current.setDraft('8/8 bad'));
    actSync(() => t.mock.timers.tick(299));
    assert.equal(h.current.fenError, null);
    actSync(() => t.mock.timers.tick(1));
    assert.equal(
      h.current.fenError,
      validateFENDetailed('8/8 bad').errorMessage
    );
    assert.equal(typeof h.current.fenError, 'string');
    actSync(() => h.current.setDraft(''));
    assert.equal(h.current.fenError, null);
    h.unmount();
  });

  test('adopts a new fen from the parent but ignores its own echo', () => {
    const { h } = mount(START);
    actSync(() => h.current.setDraft(`  ${OTHER} `));
    h.rerender({ fen: OTHER });
    assert.equal(h.current.localFen, `  ${OTHER} `);
    h.rerender({ fen: THIRD });
    assert.equal(h.current.localFen, THIRD);
    h.unmount();
  });

  test('a parent update replaces a draft that is still being typed', () => {
    const { h } = mount(START);
    actSync(() => h.current.setDraft('half typed'));
    h.rerender({ fen: OTHER });
    assert.equal(h.current.localFen, OTHER);
    h.unmount();
  });

  test('start position and clear board load their fens and notify the parent', () => {
    const { h, changes } = mount(OTHER);
    actSync(() => h.current.handleStartPosition());
    assert.equal(h.current.localFen, STARTING_FEN);
    actSync(() => h.current.handleClearBoard());
    assert.equal(h.current.localFen, EMPTY_FEN);
    assert.deepEqual(changes, [STARTING_FEN, EMPTY_FEN]);
    h.unmount();
  });

  test('blur commits a differing draft and always calls the blur callback', () => {
    let blurs = 0;
    const { h, changes } = mount(START, () => blurs++);
    actSync(() => h.current.handleBlur());
    assert.deepEqual(changes, []);
    actSync(() => h.current.setDraft('typing'));
    actSync(() => h.current.handleBlur());
    assert.deepEqual(changes, ['typing']);
    assert.equal(blurs, 2);
    h.unmount();
  });

  test('exposes the latest draft through localFenRef', () => {
    const { h } = mount(START);
    actSync(() => h.current.setDraft('abc'));
    assert.equal(h.current.localFenRef.current, 'abc');
    h.unmount();
  });
});

const POPEYE = [
  'BeginProblem',
  'Author Loyd',
  'Title Puzzle',
  'Stipulation #2',
  'Pieces White Ke1',
  'Pieces Black Ke8',
  'EndProblem'
].join('\n');

function captureDownloads() {
  const files: Array<{ name: string; blob: Blob }> = [];
  let pending: Blob | null = null;
  stubProperty(URL, 'createObjectURL', (blob: Blob) => {
    pending = blob;
    return 'blob:test';
  });
  stubProperty(URL, 'revokeObjectURL', () => {});
  const link = {
    href: '',
    download: '',
    rel: '',
    click() {
      if (pending === null) throw new Error('no blob was created');
      files.push({ name: link.download, blob: pending });
    }
  };
  stubGlobal('document', {
    createElement: () => link,
    body: {
      appendChild: () => {},
      removeChild: () => {},
      contains: () => false
    }
  });
  return files;
}

const textsOf = (files: Array<{ blob: Blob }>) =>
  Promise.all(files.map((f) => f.blob.text()));

describe('project persistence', () => {
  beforeEach(() => {
    installFakeIndexedDb();
  });

  afterEach(() => {
    restoreStubs();
    storage.clear();
  });

  const writes = () => storage.getItem(LATEX_STORAGE_KEY);
  const mount = (project: LatexProject) =>
    renderHook(
      (p: { project: LatexProject }) => useProjectPersistence(p.project),
      {
        project
      }
    );
  const edited = (project: LatexProject, title: string): LatexProject => ({
    ...project,
    settings: { ...project.settings, title }
  });

  test('does not write an untouched project', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    t.mock.timers.tick(1000);
    assert.equal(writes(), null);
    h.unmount();
    assert.equal(writes(), null);
  });

  test('writes a changed project after the debounce, once', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    t.mock.timers.tick(299);
    assert.equal(writes(), null);
    t.mock.timers.tick(1);
    assert.equal(writes(), JSON.stringify(next));
    storage.removeItem(LATEX_STORAGE_KEY);
    h.unmount();
    assert.equal(writes(), null);
  });

  test('restarts the debounce on every change and saves only the latest', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    h.rerender({ project: edited(project, 'one') });
    t.mock.timers.tick(200);
    const last = edited(project, 'two');
    h.rerender({ project: last });
    t.mock.timers.tick(200);
    assert.equal(writes(), null);
    t.mock.timers.tick(100);
    assert.equal(writes(), JSON.stringify(last));
    h.unmount();
  });

  test('flushes a pending change on unmount', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    h.unmount();
    assert.equal(writes(), JSON.stringify(next));
  });

  test('flushes a pending change when the page is hidden', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    dispatchEvent(new Event('pagehide'));
    assert.equal(writes(), JSON.stringify(next));
    h.unmount();
  });

  test('retries a failed write on the next flush', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    stubProperty(storage, 'setItem', () => {
      throw new Error('quota');
    });
    h.rerender({ project: next });
    t.mock.timers.tick(300);
    assert.equal(writes(), null);
    restoreStubs();
    installFakeIndexedDb();
    h.unmount();
    assert.equal(writes(), JSON.stringify(next));
  });

  test('returns a ref to the latest project', () => {
    const project = createDefaultProject();
    const h = mount(project);
    const next = edited(project, 'T');
    h.rerender({ project: next });
    assert.equal(h.current.latest.current, next);
    h.unmount();
  });
});

describe('latex project hook', () => {
  beforeEach(() => {
    installFakeIndexedDb();
  });

  afterEach(() => {
    restoreStubs();
    storage.clear();
    session.clear();
  });

  const mount = (build = false) =>
    renderHook((p: { build: boolean }) => useLatexProject(p.build), { build });
  const fens = (h: { current: { project: LatexProject } }) =>
    h.current.project.positions.map((p) => p.fen);
  const lines = [START, OTHER, THIRD].join('\n');

  test('starts from an empty project with nothing to undo', () => {
    const h = mount();
    const state = h.current;
    assert.deepEqual(fens(h), []);
    assert.deepEqual(state.project.settings, DEFAULT_SETTINGS);
    assert.equal(state.project.selectedId, '');
    assert.equal(state.build, null);
    assert.equal(state.invalidCount, 0);
    assert.equal(state.isFull, false);
    assert.equal(state.canUndo, false);
    h.unmount();
  });

  test('restores a stored project and sanitises it', () => {
    const stored = createDefaultProject();
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        ...stored,
        positions: [{ ...stored.positions[0], fen: OTHER }],
        settings: { ...stored.settings, columns: 99, title: 'Kept' }
      })
    );
    const h = mount();
    assert.deepEqual(fens(h), [OTHER]);
    assert.equal(h.current.project.settings.title, 'Kept');
    assert.equal(h.current.project.settings.columns, DEFAULT_SETTINGS.columns);
    h.unmount();
  });

  test('keeps imported starting-position diagrams when assigning a project id', () => {
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        positions: [{ id: 'old', fen: START }],
        selectedId: 'old',
        settings: { ...DEFAULT_SETTINGS, columns: 3 }
      })
    );
    const h = mount();
    assert.deepEqual(fens(h), [START]);
    assert.equal(h.current.project.selectedId, 'old');
    assert.equal(h.current.project.settings.columns, 3);
    const saved = JSON.parse(storage.getItem(LATEX_STORAGE_KEY) ?? '{}');
    assert.equal(saved.id, h.current.project.id);
    h.unmount();
  });

  test('keeps a starting-position diagram the user added to a saved project', () => {
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        ...createDefaultProject(),
        id: 'saved',
        positions: [{ id: 'mine', fen: START }],
        selectedId: 'mine'
      })
    );
    const h = mount();
    assert.deepEqual(fens(h), [START]);
    assert.equal(h.current.project.id, 'saved');
    h.unmount();
  });

  test('builds code only while building is enabled', () => {
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({ ...createDefaultProject(), positions: [{ fen: OTHER }] })
    );
    const h = renderHook((p: { build: boolean }) => useLatexProject(p.build), {
      build: true
    });
    assert.equal(typeof h.current.build?.code, 'string');
    assert.equal(h.current.build?.error, null);
    h.rerender({ build: false });
    assert.equal(h.current.build, null);
    h.unmount();
  });

  test('forces the diagram package when a fairy position is present', () => {
    const stored = createDefaultProject();
    storage.setItem(
      LATEX_STORAGE_KEY,
      JSON.stringify({
        ...stored,
        positions: [{ ...stored.positions[0], fen: POPEYE }],
        settings: { ...stored.settings, latexPackage: 'chessboard' }
      })
    );
    const h = mount();
    assert.equal(h.current.project.settings.latexPackage, 'diagram');
    h.unmount();
  });

  test('imports positions staged by another page and consumes them', async () => {
    session.setItem(
      LATEX_HANDOFF_KEY,
      JSON.stringify([
        { fen: OTHER, flipped: true, caption: 'cap' },
        { fen: 'junk' },
        42
      ])
    );
    const h = mount();
    await actAsync(async () => {
      await readProject(h.current.project.id);
    });
    assert.deepEqual(fens(h), [OTHER]);
    assert.equal(h.current.project.positions[0]!.flipped, true);
    assert.equal(h.current.project.positions[0]!.caption, 'cap');
    assert.equal(session.getItem(LATEX_HANDOFF_KEY), null);
    h.unmount();
  });

  test('addFromText fills an empty project, then addFen appends and selects', () => {
    const h = mount();
    let count = -1;
    actSync(() => {
      count = h.current.actions.addFromText(
        `${OTHER}|Loyd|Source|#2\nnonsense`
      );
    });
    assert.equal(count, 1);
    const [only] = h.current.project.positions;
    assert.deepEqual(
      [only!.fen, only!.author, only!.source, only!.stipulation],
      [OTHER, 'Loyd', 'Source', '#2']
    );
    actSync(() => h.current.actions.addFen(THIRD));
    assert.deepEqual(fens(h), [OTHER, THIRD]);
    assert.equal(
      h.current.project.selectedId,
      h.current.project.positions[1]!.id
    );
    actSync(() => {
      count = h.current.actions.addFromText('nothing usable');
    });
    assert.equal(count, 0);
    assert.deepEqual(fens(h), [OTHER, THIRD]);
    h.unmount();
  });

  test('addFens skips known positions and counts what it was given', () => {
    const h = mount();
    let count = -1;
    actSync(() => {
      count = h.current.actions.addFens([OTHER, OTHER]);
    });
    assert.equal(count, 2);
    assert.deepEqual(fens(h), [OTHER, OTHER]);
    actSync(() => {
      count = h.current.actions.addFens([OTHER]);
    });
    assert.equal(count, 1);
    assert.deepEqual(fens(h), [OTHER, OTHER]);
    actSync(() => {
      count = h.current.actions.addFens([]);
    });
    assert.equal(count, 0);
    h.unmount();
  });

  test('counts positions whose fen cannot be used', () => {
    const h = mount();
    actSync(() => h.current.actions.addFen('junk'));
    assert.equal(h.current.invalidCount, 1);
    actSync(() => h.current.actions.addFen(OTHER));
    assert.equal(h.current.invalidCount, 1);
    h.unmount();
  });

  test('removal, import and their Redo steps restore the complete project', () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    const before = h.current.project;
    actSync(() => h.current.actions.remove(before.positions[1]!.id));
    assert.deepEqual(fens(h), [START, THIRD]);
    assert.equal(h.current.canUndo, true);
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, before);
    assert.equal(h.current.canUndo, true);
    assert.equal(h.current.canRedo, true);
    actSync(() => h.current.actions.undo());
    assert.deepEqual(fens(h), []);
    assert.equal(h.current.canUndo, false);
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, before);
    actSync(() => h.current.actions.redo());
    assert.deepEqual(fens(h), [START, THIRD]);
    assert.equal(h.current.canRedo, false);
    h.unmount();
  });

  test('removing an unknown position leaves nothing to undo', () => {
    const h = mount();
    actSync(() => h.current.actions.remove('missing'));
    assert.equal(h.current.canUndo, false);
    h.unmount();
  });

  test('Undo reverses later edits in order and Redo restores their exact results', () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    const original = h.current.project;
    const [first, removed] = original.positions;
    actSync(() => h.current.actions.remove(removed!.id));
    actSync(() =>
      h.current.actions.updatePosition(first!.id, { author: 'Edited author' })
    );
    actSync(() =>
      h.current.actions.updateSettings({ title: 'Edited collection' })
    );
    actSync(() => h.current.actions.addFen(OTHER));
    const edited = h.current.project;
    for (let index = 0; index < 4; index++)
      actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, original);
    for (let index = 0; index < 4; index++)
      actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, edited);
    assert.equal(h.current.project.positions[0]!.author, 'Edited author');
    assert.equal(h.current.project.settings.title, 'Edited collection');
    assert.deepEqual(fens(h), [START, THIRD, OTHER]);
    h.unmount();
  });

  test('Undo and Redo preserve the 100-diagram limit', () => {
    const h = mount();
    actSync(
      () =>
        void h.current.actions.addFromText(Array(100).fill(OTHER).join('\n'))
    );
    const full = h.current.project;
    actSync(() => h.current.actions.remove(full.positions[0]!.id));
    const removed = h.current.project;
    actSync(() => h.current.actions.addFen(THIRD));
    const added = h.current.project;
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, removed);
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project, full);
    actSync(() => h.current.actions.redo());
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project, added);
    assert.equal(h.current.project.positions.length, 100);
    h.unmount();
  });

  test('New keeps the previous project in the library and opens an empty one', async () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    actSync(() => h.current.actions.remove(h.current.project.positions[2]!.id));
    const before = h.current.project;
    actSync(() => h.current.actions.newProject());
    assert.deepEqual(fens(h), []);
    assert.equal(h.current.project.selectedId, '');
    assert.notEqual(h.current.project.id, before.id);
    assert.equal(h.current.canUndo, false);
    const library = await listProjects();
    assert.deepEqual(
      library.map(({ id, project }) => [
        id,
        project.positions.map((p) => p.fen)
      ]),
      [[before.id, [START, OTHER]]]
    );
    actSync(() => h.current.actions.openProject(library[0]!.project));
    assert.deepEqual(fens(h), [START, OTHER]);
    assert.equal(h.current.project.id, before.id);
    assert.equal(h.current.canUndo, false);
    h.unmount();
  });

  test('editing actions change the project and create undo steps', () => {
    const h = mount();
    actSync(() => void h.current.actions.addFromText(lines));
    const [a, b, c] = h.current.project.positions;
    actSync(() => h.current.actions.select(b!.id));
    assert.equal(h.current.project.selectedId, b!.id);
    actSync(() => h.current.actions.move(c!.id, -1));
    assert.deepEqual(
      h.current.project.positions.map((p) => p.id),
      [a!.id, c!.id, b!.id]
    );
    actSync(() =>
      h.current.actions.updatePosition(a!.id, { caption: 'first' })
    );
    actSync(() => h.current.actions.updateSettings({ title: 'Book' }));
    actSync(() => h.current.actions.applyToAll({ author: 'All' }));
    actSync(() => h.current.actions.duplicate(a!.id));
    const { positions, settings } = h.current.project;
    assert.equal(settings.title, 'Book');
    assert.deepEqual(
      positions.map((p) => [p.fen, p.caption, p.author]),
      [
        [START, 'first', 'All'],
        [START, 'first', 'All'],
        [THIRD, '', 'All'],
        [OTHER, '', 'All']
      ]
    );
    assert.equal(h.current.canUndo, true);
    actSync(() => h.current.actions.undo());
    assert.equal(h.current.project.positions.length, 3);
    actSync(() => h.current.actions.redo());
    assert.equal(h.current.project.positions.length, 4);
    h.unmount();
  });

  test('reports a full project and refuses further additions', () => {
    const h = mount();
    const full = {
      ...createDefaultProject(),
      positions: Array.from({ length: LATEX_MAX_POSITIONS }, (_, i) =>
        createPosition(`f${i}`)
      )
    };
    actSync(() =>
      h.current.actions.openProject({
        ...full,
        selectedId: full.positions[0]!.id
      })
    );
    assert.equal(h.current.isFull, true);
    actSync(() => h.current.actions.addFen(OTHER));
    assert.equal(h.current.project.positions.length, LATEX_MAX_POSITIONS);
    actSync(() => h.current.actions.remove(full.positions[0]!.id));
    assert.equal(h.current.isFull, false);
    h.unmount();
  });

  test('persists changes to storage after the debounce and on unmount', (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const h = mount();
    actSync(() => h.current.actions.updateSettings({ title: 'Saved' }));
    assert.equal(storage.getItem(LATEX_STORAGE_KEY), null);
    actSync(() => t.mock.timers.tick(300));
    assert.equal(
      JSON.parse(storage.getItem(LATEX_STORAGE_KEY) ?? 'null').settings.title,
      'Saved'
    );
    actSync(() => h.current.actions.updateSettings({ title: 'Later' }));
    h.unmount();
    assert.equal(
      JSON.parse(storage.getItem(LATEX_STORAGE_KEY) ?? 'null').settings.title,
      'Later'
    );
  });
});

describe('studio files', () => {
  afterEach(() => {
    restoreStubs();
  });

  const messages: string[] = [];
  const calls: string[] = [];
  const first = createPosition(START);
  const project = {
    ...createDefaultProject(),
    positions: [first],
    selectedId: first.id
  };
  const build: BuildResult = {
    code: '\\documentclass{article}',
    skipped: [],
    error: null
  };

  const mount = (
    withBuild: BuildResult | null = build,
    replaced: LatexProject[] = []
  ) => {
    messages.length = 0;
    calls.length = 0;
    const actions = {
      openProject: (next: LatexProject) => replaced.push(next),
      newProject: () => calls.push('newProject')
    };
    return renderHook(
      (p: { build: BuildResult | null }) =>
        useStudioFiles({
          project,
          build: p.build,
          actions: actions as never,
          error: (m) => messages.push(`err:${m}`),
          onOpened: () => calls.push('opened'),
          onNew: () => calls.push('onNew')
        }),
      { build: withBuild }
    );
  };

  const file = (size: number, text: () => Promise<string>) =>
    ({ size, text }) as File;

  test('downloads the code as a tex file with the chosen name', async () => {
    const files = captureDownloads();
    const h = mount();
    actSync(() => h.current.handleDownload());
    actSync(() => h.current.setFileName('  my-draft  '));
    actSync(() => h.current.handleDownload());
    actSync(() => h.current.setFileName('   '));
    actSync(() => h.current.handleDownload());
    assert.deepEqual(
      files.map((f) => f.name),
      ['chess-diagrams.tex', 'my-draft.tex', 'chess-diagrams.tex']
    );
    assert.deepEqual(await textsOf(files), [
      build.code,
      build.code,
      build.code
    ]);
    assert.equal(files[0]!.blob.type, 'application/x-tex;charset=utf-8');
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('does nothing without generated code', () => {
    const files = captureDownloads();
    stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('unused')) }
    });
    const h = mount(null);
    actSync(() => h.current.handleDownload());
    actSync(() => h.current.handleCopy());
    assert.deepEqual(files, []);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('copies the code and flags it as copied for a moment', async (t: TestContext) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const written: string[] = [];
    stubGlobal('navigator', {
      clipboard: { writeText: async (text: string) => void written.push(text) }
    });
    const h = mount();
    await actAsync(async () => h.current.handleCopy());
    assert.deepEqual(written, [build.code]);
    assert.deepEqual(messages, []);
    assert.equal(h.current.copied, true);
    actSync(() => t.mock.timers.tick(1500));
    assert.equal(h.current.copied, false);
    h.unmount();
  });

  test('announces the copy even when the clipboard is blocked', async () => {
    stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('blocked')) }
    });
    const h = mount();
    await actAsync(async () => h.current.handleCopy());
    assert.equal(h.current.copied, false);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('saves the project as json', async () => {
    const files = captureDownloads();
    const h = mount();
    actSync(() => h.current.handleSave());
    assert.deepEqual(
      files.map((f) => f.name),
      ['latex-studio-project.json']
    );
    assert.deepEqual(await textsOf(files), [serializeProject(project)]);
    assert.equal(files[0]!.blob.type, 'application/json');
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('opens a project file and reports how many diagrams loaded', async () => {
    const replaced: LatexProject[] = [];
    const h = mount(build, replaced);
    const two = {
      ...project,
      positions: [project.positions[0]!, createPosition(OTHER)]
    };
    await actAsync(() =>
      h.current.handleOpen(file(10, async () => serializeProject(two)))
    );
    await actAsync(() =>
      h.current.handleOpen(file(10, async () => serializeProject(project)))
    );
    assert.deepEqual(
      replaced.map((p) => p.positions.map((q) => q.fen)),
      [[START, OTHER], [START]]
    );
    assert.equal(new Set([project.id, ...replaced.map((p) => p.id)]).size, 3);
    assert.deepEqual(calls, ['opened', 'opened']);
    assert.deepEqual(messages, []);
    h.unmount();
  });

  test('rejects oversized, unreadable and malformed project files', async () => {
    const replaced: LatexProject[] = [];
    const h = mount(build, replaced);
    let read = 0;
    await actAsync(() =>
      h.current.handleOpen(
        file(PROJECT_FILE_MAX_BYTES + 1, async () => (read++, '{}'))
      )
    );
    await actAsync(() =>
      h.current.handleOpen(file(1, () => Promise.reject(new Error('io'))))
    );
    await actAsync(() => h.current.handleOpen(file(1, async () => 'not json')));
    assert.deepEqual(messages, [
      'err:That file is too large to be a LaTeX Studio project.',
      'err:That file is not a LaTeX Studio project.',
      'err:That file is not a LaTeX Studio project.'
    ]);
    assert.equal(read, 0);
    assert.deepEqual(replaced, []);
    assert.deepEqual(calls, []);
    assert.equal(parseProjectFile('not json'), null);
    h.unmount();
  });

  test('accepts a file exactly at the size limit', async () => {
    const replaced: LatexProject[] = [];
    const h = mount(build, replaced);
    await actAsync(() =>
      h.current.handleOpen(
        file(PROJECT_FILE_MAX_BYTES, async () => serializeProject(project))
      )
    );
    assert.equal(replaced.length, 1);
    h.unmount();
  });

  test('New starts another project without a notification', () => {
    const h = mount();
    actSync(() => h.current.handleNew());
    assert.deepEqual(calls, ['newProject', 'onNew']);
    assert.deepEqual(messages, []);
    h.unmount();
  });
});

describe('diagram list', () => {
  const build = (count: number, selected = 0) => {
    const positions = Array.from({ length: count }, (_, i) =>
      createPosition(`fen-${i}`, {
        caption: `Caption ${i}`,
        author: i % 2 ? 'Odd' : 'Even'
      })
    );
    return {
      ...createDefaultProject(),
      positions,
      selectedId: positions[selected]!.id
    };
  };
  const mount = (project: LatexProject, query = '') =>
    renderHook(
      (p: { project: LatexProject; query: string }) =>
        useDiagramList(p.project, p.query),
      {
        project,
        query
      }
    );
  const shownIndexes = (h: { current: { shown: Array<{ index: number }> } }) =>
    h.current.shown.map((s) => s.index);

  test('shows the first page with the selection and counts pages', () => {
    const h = mount(build(20));
    assert.equal(PAGE_SIZE, 8);
    assert.equal(h.current.page, 0);
    assert.equal(h.current.pageCount, 3);
    assert.deepEqual(shownIndexes(h), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.equal(h.current.matches.length, 20);
    h.unmount();
  });

  test('has one empty page for an empty query result', () => {
    const h = mount(build(5), 'zzz');
    assert.equal(h.current.pageCount, 1);
    assert.equal(h.current.page, 0);
    assert.deepEqual(h.current.shown, []);
    assert.deepEqual(h.current.matches, []);
    h.unmount();
  });

  test('follows the selection to its page', () => {
    const h = mount(build(20, 17));
    assert.equal(h.current.page, 2);
    assert.deepEqual(shownIndexes(h), [16, 17, 18, 19]);
    const moved = build(20, 8);
    h.rerender({
      project: { ...(h.current.matches.length ? moved : moved) },
      query: ''
    });
    assert.equal(h.current.page, 1);
    h.unmount();
  });

  test('filters case-insensitively across fields and keeps original indexes', () => {
    const h = mount(build(6), '  ODD ');
    assert.deepEqual(
      h.current.matches.map((m) => m.index),
      [1, 3, 5]
    );
    h.rerender({ project: build(6), query: 'caption 4' });
    assert.deepEqual(
      h.current.matches.map((m) => m.index),
      [4]
    );
    h.rerender({ project: build(6), query: 'FEN-2' });
    assert.deepEqual(
      h.current.matches.map((m) => m.index),
      [2]
    );
    h.unmount();
  });

  test('a manual page sticks until the selection or query changes', () => {
    const project = build(20);
    const h = mount(project);
    actSync(() => h.current.goToPage(2));
    assert.equal(h.current.page, 2);
    h.rerender({
      project: { ...project, positions: [...project.positions] },
      query: ''
    });
    assert.equal(h.current.page, 2);
    h.rerender({
      project: { ...project, selectedId: project.positions[1]!.id },
      query: ''
    });
    assert.equal(h.current.page, 0);
    h.unmount();
  });

  test('clamps a manual page when the list shrinks', () => {
    const project = build(20);
    const h = mount(project);
    actSync(() => h.current.goToPage(2));
    const shorter = { ...project, positions: project.positions.slice(0, 9) };
    h.rerender({ project: shorter, query: '' });
    assert.equal(h.current.pageCount, 2);
    assert.equal(h.current.page, 1);
    assert.deepEqual(shownIndexes(h), [8]);
    h.unmount();
  });

  test('clamps an out-of-range manual page request', () => {
    const h = mount(build(5));
    actSync(() => h.current.goToPage(50));
    assert.equal(h.current.page, 0);
    h.unmount();
  });

  test('page follows the first page when the selection is filtered out', () => {
    const h = mount(build(20, 17), 'Even');
    assert.equal(h.current.matches.length, 10);
    assert.equal(h.current.page, 0);
    h.unmount();
  });
});

describe('home board state', () => {
  afterEach(() => {
    restoreStubs();
    storage.clear();
    location.search = '';
    location.hash = '';
    location.href = 'https://chessviewer.test/';
    historyCalls.length = 0;
  });

  const mount = (variant?: 'standard' | 'fairy') =>
    renderHookWithin(BoardAppearanceProvider, () => useHomeBoardState(variant));

  test('starts from the stored defaults per variant', () => {
    const standard = mount();
    assert.equal(standard.current.fen, START);
    assert.equal(standard.current.boardSize, 4);
    assert.equal(standard.current.pieceStyle, 'cburnett');
    assert.equal(standard.current.fileName, 'chess-position');
    assert.equal(standard.current.exportQuality, 2);
    assert.equal(standard.current.flipped, false);
    standard.unmount();
    const fairy = mount('fairy');
    assert.equal(fairy.current.fen, '8/8/8/8/8/8/8/8 w - - 0 1');
    fairy.unmount();
  });

  test('replaces a stored fairy position with the start position on the standard board', () => {
    storage.setItem('chess-fen', JSON.stringify(POPEYE));
    const h = mount();
    assert.equal(h.current.fen, START);
    h.unmount();
    storage.setItem('fairy-position', JSON.stringify(POPEYE));
    const fairy = mount('fairy');
    assert.equal(fairy.current.fen, POPEYE);
    fairy.unmount();
  });

  test('adopts a valid shared fen from the query and strips it from the url', () => {
    location.search = `?fen=${encodeURIComponent(OTHER)}&keep=1`;
    location.href = `https://chessviewer.test/?fen=${encodeURIComponent(OTHER)}&keep=1`;
    const h = mount();
    assert.equal(h.current.fen, OTHER);
    assert.equal(historyCalls.length, 1);
    assert.deepEqual(historyCalls[0]?.slice(0, 1), [{}]);
    assert.equal(historyCalls[0]?.[2], 'https://chessviewer.test/?keep=1');
    h.unmount();
  });

  test('adopts a fen from the position fragment and clears the hash', () => {
    location.hash = `#position=${encodeURIComponent(OTHER)}`;
    location.href = `https://chessviewer.test/#position=${encodeURIComponent(OTHER)}`;
    const h = mount();
    assert.equal(h.current.fen, OTHER);
    assert.equal(historyCalls[0]?.[2], 'https://chessviewer.test/');
    h.unmount();
  });

  test('ignores an invalid shared fen but still cleans the url', () => {
    location.search = '?fen=garbage';
    location.href = 'https://chessviewer.test/?fen=garbage';
    const h = mount();
    assert.equal(h.current.fen, START);
    assert.equal(historyCalls[0]?.[2], 'https://chessviewer.test/');
    h.unmount();
  });

  test('ignores an oversized shared fen', () => {
    const long = `${START}${' '.repeat(MAX_POSITION_LENGTH)}`;
    location.search = `?fen=${encodeURIComponent(long)}`;
    location.href = `https://chessviewer.test/?fen=${encodeURIComponent(long)}`;
    const h = mount();
    assert.equal(h.current.fen, START);
    h.unmount();
  });

  test('redirects a shared fairy position on the standard board to the fairy page', (t: TestContext) => {
    const replaced: string[] = [];
    t.mock.method(
      location,
      'replace',
      (url: string) => void replaced.push(url)
    );
    location.hash = `#position=${encodeURIComponent(POPEYE)}`;
    const h = mount();
    assert.deepEqual(replaced, [
      `/fairy-chess#position=${encodeURIComponent(POPEYE)}`
    ]);
    assert.equal(h.current.fen, START);
    assert.deepEqual(historyCalls, []);
    h.unmount();
  });

  test('keeps a shared fairy position on the fairy board', () => {
    location.hash = `#position=${encodeURIComponent(POPEYE)}`;
    location.href = `https://chessviewer.test/#position=${encodeURIComponent(POPEYE)}`;
    const h = mount('fairy');
    assert.equal(h.current.fen, POPEYE);
    h.unmount();
  });

  test('sanitises stored square colours when mounting', () => {
    storage.setItem('chess-light-square', JSON.stringify('url(evil)'));
    storage.setItem('chess-dark-square', JSON.stringify('#112233'));
    const h = mount();
    assert.equal(h.current.lightSquare, '#f0d9b5');
    assert.equal(h.current.darkSquare, '#112233');
    h.unmount();
  });

  test('follows colour changes from other tabs and returning visibility', () => {
    const h = mount();
    storage.setItem('chess-dark-square', JSON.stringify('#445566'));
    actSync(() => void browserWindow.dispatchEvent(new Event('storage')));
    assert.equal(h.current.darkSquare, '#445566');
    storage.setItem('chess-light-square', JSON.stringify('#aabbcc'));
    browserDocument.visibilityState = 'hidden';
    actSync(
      () => void browserDocument.dispatchEvent(new Event('visibilitychange'))
    );
    assert.equal(h.current.lightSquare, '#f0d9b5');
    browserDocument.visibilityState = 'visible';
    actSync(
      () => void browserDocument.dispatchEvent(new Event('visibilitychange'))
    );
    assert.equal(h.current.lightSquare, '#aabbcc');
    h.unmount();
  });

  test('stops following colour changes after unmount', () => {
    const h = mount();
    h.unmount();
    const reads: string[] = [];
    stubProperty(storage, 'getItem', (key: string) => {
      reads.push(key);
      return null;
    });
    browserWindow.dispatchEvent(new Event('storage'));
    browserDocument.dispatchEvent(new Event('visibilitychange'));
    assert.deepEqual(reads, []);
  });

  test('normalises a stored export quality', () => {
    storage.setItem('chess-export-quality', JSON.stringify(99));
    const h = mount();
    assert.equal(h.current.exportQuality, 2);
    h.unmount();
  });
});

describe('export wizard', () => {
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
      'Board size must be between 4cm and 8cm.'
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

describe('export tab', () => {
  afterEach(() => {
    restoreStubs();
    location.search = '';
    location.pathname = '/';
    historyCalls.length = 0;
  });

  const mount = () => {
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

describe('problem collection', () => {
  const PLAIN = 'BeginProblem\nPieces White Ke1\nPieces Black Ke8\nEndProblem';
  const BAD = 'garbage';
  const BAD_REASON = 'Invalid FEN: expected 8 ranks, got 1';

  const mount = () => {
    const positions: string[] = [];
    const notes: Array<[string, string]> = [];
    const h = renderHook(() =>
      useProblemCollection(
        (position) => positions.push(position),
        (message, type) => notes.push([message, type])
      )
    );
    return { h, positions, notes };
  };

  test('opens at the first showable problem and describes every problem', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.open('set.inp', [BAD, PLAIN, POPEYE]));
    assert.deepEqual(h.current.collection, {
      name: 'set.inp',
      index: 1,
      problems: [
        { source: BAD, label: '1. Cannot be shown', error: BAD_REASON },
        { source: PLAIN, label: '2.', error: null },
        { source: POPEYE, label: '3. Loyd Puzzle #2', error: null }
      ]
    });
    assert.deepEqual(positions, [PLAIN]);
    assert.deepEqual(notes, []);
    h.unmount();
  });

  test('opens at the first problem and explains when none can be shown', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.open('bad.inp', [BAD, 'also bad']));
    assert.equal(h.current.collection?.index, 0);
    assert.deepEqual(positions, []);
    assert.deepEqual(notes, [
      [`Problem 1 cannot be shown: ${BAD_REASON}`, 'error']
    ]);
    h.unmount();
  });

  test('select moves between problems and reports the ones that fail', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.open('set.inp', [BAD, PLAIN, POPEYE]));
    notes.length = 0;
    actSync(() => h.current.select(2));
    assert.equal(h.current.collection?.index, 2);
    actSync(() => h.current.select(0));
    assert.equal(h.current.collection?.index, 0);
    assert.deepEqual(positions, [PLAIN, POPEYE]);
    assert.deepEqual(notes, [
      [`Problem 1 cannot be shown: ${BAD_REASON}`, 'error']
    ]);
    h.unmount();
  });

  test('select ignores indexes outside the collection', () => {
    const { h, positions } = mount();
    actSync(() => h.current.open('set.inp', [PLAIN, POPEYE]));
    const before = h.current.collection;
    for (const index of [-1, 2, 99, 1.5, Number.NaN]) {
      actSync(() => h.current.select(index));
    }
    assert.equal(h.current.collection, before);
    assert.deepEqual(positions, [PLAIN]);
    h.unmount();
  });

  test('select does nothing before a collection is opened or after it is closed', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.select(0));
    assert.equal(h.current.collection, null);
    actSync(() => h.current.open('set.inp', [PLAIN, POPEYE]));
    actSync(() => h.current.close());
    assert.equal(h.current.collection, null);
    actSync(() => h.current.select(1));
    assert.equal(h.current.collection, null);
    assert.deepEqual(positions, [PLAIN]);
    assert.deepEqual(notes, []);
    h.unmount();
  });
});

describe('composition file', () => {
  afterEach(restoreStubs);

  const file = (name: string, size: number, text: () => Promise<string>) =>
    ({ name, size, text }) as File;

  const mount = (fen = START) => {
    const calls: unknown[][] = [];
    const h = renderHook(
      (p: { fen: string }) =>
        useCompositionFile({
          fen: p.fen,
          onPosition: (position) => calls.push(['position', position]),
          onCollection: (name, problems) =>
            calls.push(['collection', name, problems]),
          notify: (message, type) => calls.push(['notify', message, type])
        }),
      { fen }
    );
    return { h, calls };
  };

  test('rejects a file over one megabyte without reading it', async () => {
    const { h, calls } = mount();
    let reads = 0;
    await actAsync(() =>
      h.current.importFile(
        file('big.inp', 1024 * 1024 + 1, async () => (reads++, START))
      )
    );
    assert.deepEqual(calls, [
      ['notify', 'Choose a Popeye or FEN file up to 1 MB.', 'error']
    ]);
    assert.equal(reads, 0);
    h.unmount();
  });

  test('opens a fen file at exactly one megabyte', async () => {
    const { h, calls } = mount();
    await actAsync(() =>
      h.current.importFile(
        file('edge.fen', 1024 * 1024, async () => `\n${START}  \n`)
      )
    );
    assert.deepEqual(calls, [['position', START]]);
    h.unmount();
  });

  test('opens a single popeye problem as one position', async () => {
    const { h, calls } = mount();
    await actAsync(() =>
      h.current.importFile(file('one.inp', 10, async () => POPEYE))
    );
    assert.deepEqual(calls, [['position', POPEYE]]);
    h.unmount();
  });

  test('hands several problems to the collection instead of opening one', async () => {
    const { h, calls } = mount();
    const text = `${POPEYE}\n${POPEYE}\n`;
    await actAsync(() =>
      h.current.importFile(file('many.inp', 10, async () => text))
    );
    const problems = popeyeProblems(text);
    assert.equal(problems.length, 2);
    assert.deepEqual(calls, [['collection', 'many.inp', problems]]);
    h.unmount();
  });

  test('explains why a file is not usable', async () => {
    const { h, calls } = mount();
    await actAsync(() =>
      h.current.importFile(file('bad.txt', 10, async () => 'garbage'))
    );
    await actAsync(() =>
      h.current.importFile(file('empty.txt', 0, async () => '   '))
    );
    assert.deepEqual(calls, [
      ['notify', 'Invalid FEN: expected 8 ranks, got 1', 'error'],
      ['notify', 'FEN is empty.', 'error']
    ]);
    h.unmount();
  });

  test('saveFile refuses an invalid position', () => {
    const files = captureDownloads();
    const { h, calls } = mount('garbage');
    actSync(() => h.current.saveFile());
    assert.deepEqual(calls, [
      ['notify', 'Invalid FEN: expected 8 ranks, got 1', 'error']
    ]);
    assert.deepEqual(files, []);
    h.unmount();
  });

  test('saveFile writes the current position as a popeye input file', async () => {
    const files = captureDownloads();
    const { h, calls } = mount();
    actSync(() => h.current.saveFile());
    assert.deepEqual(
      files.map((f) => f.name),
      ['fairy-problem.inp']
    );
    assert.deepEqual(await textsOf(files), [
      'BeginProblem\nRemark ChessViewerFEN w KQkq - 0 1\nPieces Black Ra8 Sb8 Bc8 Qd8 Ke8 Bf8 Sg8 Rh8 Pa7 Pb7 Pc7 Pd7 Pe7 Pf7 Pg7 Ph7\nPieces White Pa2 Pb2 Pc2 Pd2 Pe2 Pf2 Pg2 Ph2 Ra1 Sb1 Bc1 Qd1 Ke1 Bf1 Sg1 Rh1\nEndProblem'
    ]);
    assert.equal(files[0]?.blob.type, 'text/plain;charset=utf-8');
    assert.deepEqual(calls, []);
    h.unmount();
  });

  test('saveFile follows the latest fen after a rerender', async () => {
    const files = captureDownloads();
    const { h } = mount('garbage');
    h.rerender({ fen: POPEYE });
    actSync(() => h.current.saveFile());
    assert.equal(files.length, 1);
    assert.deepEqual(await textsOf(files), [
      'BeginProblem\nauthor Loyd\ntitle Puzzle\nstipulation #2\nPieces Black Ke8\nPieces White Ke1\nEndProblem'
    ]);
    h.unmount();
  });
});

describe('copy board image', () => {
  afterEach(restoreStubs);

  test('refuses an invalid fen before touching the clipboard', async () => {
    const errors: string[] = [];
    const h = renderHook(() =>
      useCopyBoardImage(
        {
          fen: 'garbage',
          pieceStyle: 'cburnett',
          boardSize: 4,
          exportQuality: 2,
          lightSquare: '#fff',
          darkSquare: '#000',
          flipped: false
        } as never,
        (message) => errors.push(message)
      )
    );
    let result: boolean | null = null;
    await actAsync(async () => {
      result = await h.current();
    });
    assert.equal(result, false);
    assert.deepEqual(errors, ['Copy failed: the FEN is not a valid position']);
    h.unmount();
  });
});

describe('fen export controls', () => {
  afterEach(resetExportState);

  const mount = (formats: Array<'jpeg' | 'png' | 'svg'>) => {
    const calls: string[] = [];
    const notifier = {
      info: (m: string) => calls.push(`info:${m}`),
      error: (m: string) => calls.push(`error:${m}`),
      warning: (m: string) => calls.push(`warning:${m}`)
    };
    const h = renderHook(() =>
      useFenExport({
        notifier: notifier as never,
        fens: [START],
        validFens: [START],
        positionSettings: {},
        initial: {},
        isChained: false,
        formats,
        exportConfig: {} as never,
        parsedNames: ['a'],
        activeFileName: 'a'
      })
    );
    return { h, calls };
  };
  const idle = {
    isExporting: false,
    progress: 0,
    currentFormat: '',
    status: ''
  };

  test('starts idle and not paused', () => {
    const { h } = mount(['png']);
    assert.deepEqual(h.current.exportState, idle);
    assert.equal(h.current.isPaused, false);
    h.unmount();
  });

  test('pause and resume only toggle the paused flag', () => {
    const { h } = mount(['png']);
    actSync(() => h.current.pause());
    assert.equal(h.current.isPaused, true);
    assert.deepEqual(exportState, { cancelled: false, paused: true });
    assert.deepEqual(h.current.exportState, idle);
    actSync(() => h.current.resume());
    assert.equal(h.current.isPaused, false);
    assert.deepEqual(exportState, { cancelled: false, paused: false });
    h.unmount();
  });

  test('cancel stops reporting an export in progress', () => {
    const { h } = mount(['png']);
    actSync(() => h.current.pause());
    actSync(() => h.current.cancel());
    assert.deepEqual(exportState, { cancelled: true, paused: false });
    assert.deepEqual(h.current.exportState, idle);
    h.unmount();
  });

  test('exporting with no formats selected does nothing', async () => {
    const { h, calls } = mount([]);
    await actAsync(() => h.current.exportActive());
    await actAsync(() => h.current.exportBatch());
    assert.deepEqual(h.current.exportState, idle);
    assert.deepEqual(calls, []);
    h.unmount();
  });
});
