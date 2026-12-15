import assert from 'node:assert/strict';
import {
  afterEach,
  beforeEach,
  describe,
  mock,
  test,
  type TestContext
} from 'node:test';
import { unzipSync } from 'fflate';

import { supabase } from '@/auth/core/Supabase';
import { mfaApi } from '@/auth/mfa/api';
import {
  getMfaErrorMessage,
  isProjectMfaDisabledError
} from '@/auth/mfa/errors';
import { useMfa } from '@/auth/mfa/hooks/useMfa';
import { securityEventsService } from '@/auth/security/securityEvents';
import { syncStorage } from '@/auth/storage/syncStorage';
import { useGridColumns } from '@/components/interactions/FairySetup/hooks/useGridColumns';
import { useKeywordEditor } from '@/components/interactions/FairySetup/hooks/useKeywordEditor';
import { useProblemDraft } from '@/components/interactions/FairySetup/hooks/useProblemDraft';
import {
  needsParameters,
  rankKeywords,
  uniqueKeys
} from '@/components/interactions/FairySetup/keywordSearch';
import {
  applyProblem,
  isProblemDirty,
  type ProblemFields,
  problemStatus,
  readProblem
} from '@/components/interactions/FairySetup/problemModel';
import { useArchiveDeletion } from '@/pages/FENHistoryPage/hooks/useArchiveDeletion';
import { useFENHistory } from '@/pages/FENHistoryPage/hooks/useFENHistory';
import { useFENHistoryPage } from '@/pages/FENHistoryPage/hooks/useFENHistoryPage';
import { useHistorySelection } from '@/pages/FENHistoryPage/hooks/useHistorySelection';
import { useHistoryStats } from '@/pages/FENHistoryPage/hooks/useHistoryStats';
import { useHistoryTransfer } from '@/pages/FENHistoryPage/hooks/useHistoryTransfer';
import {
  formatDate,
  formatTime
} from '@/pages/FENHistoryPage/utils/formatTimestamp';
import { getHistoryGroups } from '@/pages/FENHistoryPage/utils/historyTabs';
import type { PopeyeKeyword } from '@/shared/constants/popeyeLanguage';
import { BoardAppearanceProvider } from '@/shared/contexts/BoardAppearanceContext';
import { useDatabaseSearch } from '@/shared/hooks/useDatabaseSearch';
import { useDraftAutosave } from '@/shared/hooks/useDraftAutosave';
import { useHistoryStore } from '@/shared/hooks/useHistoryStore';
import { useBoardPieceSet, usePieceSort } from '@/shared/hooks/usePiece';
import type { ActiveHistoryEntry } from '@/shared/types';
import {
  buildManualDatabaseUrl,
  buildPdbUrl,
  buildYacpdbUrl,
  searchPositionDatabases
} from '@/shared/utils/databaseSearch';
import { deliverExportFiles } from '@/shared/utils/exportDelivery';
import {
  parseFEN,
  positionContext,
  validateFEN
} from '@/shared/utils/fenParser';
import { revise } from '@/shared/utils/historyRevision';
import {
  announceHistoryChange,
  rememberLatestCards,
  rememberPersisted
} from '@/shared/utils/historyUtils';
import { verifyHuman } from '@/shared/utils/humanVerification';
import {
  CONDITION_GRAMMAR,
  type KeywordGrammar,
  OPTION_GRAMMAR
} from '@/shared/utils/popeyeKeywords';
import {
  chooseFolderLocation,
  type ExportFile,
  writeFolder
} from '@/shared/utils/saveToFolder';
import { zipFiles } from '@/shared/utils/zipFiles';

import { actAsync, actSync, renderHook, renderHookWithin } from './support/dom';
import {
  captureConsole,
  deferred,
  memoryStorage,
  nextTask,
  restoreStubs,
  stubGlobal,
  stubProperty
} from './support/globals';

import './support/dataFlowEnv';

const FEN_A: string = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';
const FEN_B: string = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
const FEN_C: string = '7k/5K2/8/8/8/8/6Q1/8 w - - 0 1';

function card(
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry {
  return revise({
    id,
    fen: FEN_A,
    createdAt: id,
    lastActiveAt: id,
    source: 'manual',
    isFavorite: false,
    ...extra
  });
}

beforeEach(() => {
  stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  mock.restoreAll();
  restoreStubs();
});

describe('history page formatting', () => {
  test('dates and times are zero padded in the de-DE 24 hour layout', () => {
    const morning = new Date(2024, 0, 5, 9, 7).getTime();
    const afternoon = new Date(2031, 11, 31, 23, 59).getTime();
    assert.deepEqual(
      [
        formatDate(morning),
        formatTime(morning),
        formatDate(afternoon),
        formatTime(afternoon)
      ],
      ['05.01.2024', '09:07', '31.12.2031', '23:59']
    );
  });

  test('midnight is 00:00 and not 24:00', () => {
    assert.equal(formatTime(new Date(2024, 5, 1, 0, 0).getTime()), '00:00');
  });

  test('tab labels carry the exact counts in a fixed order', () => {
    const [group] = getHistoryGroups(3, 0, 12);
    assert.deepEqual(
      group?.items.map(({ id, label }) => [id, label]),
      [
        ['active', 'Active (3)'],
        ['favorites', 'Favorites (0)'],
        ['archive', 'Archive (12)']
      ]
    );
  });
});

describe('history selection', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];

  test('toggle adds then removes an id and tracks hasSelection', () => {
    const h = renderHook(() => useHistorySelection(items));
    assert.deepEqual([...h.current.selectedIds], []);
    assert.equal(h.current.hasSelection, false);
    actSync(() => h.current.toggle(2));
    actSync(() => h.current.toggle(3));
    assert.deepEqual([...h.current.selectedIds], [2, 3]);
    assert.equal(h.current.hasSelection, true);
    actSync(() => h.current.toggle(2));
    assert.deepEqual([...h.current.selectedIds], [3]);
    actSync(() => h.current.toggle(3));
    assert.equal(h.current.hasSelection, false);
    h.unmount();
  });

  test('selectAll selects every current item and clear empties it', () => {
    const h = renderHook(() => useHistorySelection(items));
    actSync(() => h.current.selectAll());
    assert.deepEqual([...h.current.selectedIds], [1, 2, 3]);
    actSync(() => h.current.clear());
    assert.deepEqual([...h.current.selectedIds], []);
    assert.equal(h.current.hasSelection, false);
    h.unmount();
  });

  test('selectAll on an empty list selects nothing', () => {
    const h = renderHook(() => useHistorySelection([]));
    actSync(() => h.current.selectAll());
    assert.deepEqual([...h.current.selectedIds], []);
    assert.equal(h.current.hasSelection, false);
    h.unmount();
  });

  test('ids that leave the list drop out of selectedIds and return with the item', () => {
    const h = renderHook(
      (list: readonly { id: number }[]) => useHistorySelection(list),
      items
    );
    actSync(() => h.current.selectAll());
    h.rerender([{ id: 2 }]);
    assert.deepEqual([...h.current.selectedIds], [2]);
    h.rerender(items);
    assert.deepEqual([...h.current.selectedIds], [1, 2, 3]);
    h.unmount();
  });

  test('selectAll follows the latest list after it changes', () => {
    const h = renderHook(
      (list: readonly { id: number }[]) => useHistorySelection(list),
      items
    );
    h.rerender([{ id: 7 }, { id: 8 }]);
    actSync(() => h.current.selectAll());
    assert.deepEqual([...h.current.selectedIds], [7, 8]);
    h.unmount();
  });

  test('the action callbacks keep their identity across renders', () => {
    const h = renderHook(
      (list: readonly { id: number }[]) => useHistorySelection(list),
      items
    );
    const { clear, toggle } = h.current;
    actSync(() => h.current.toggle(1));
    assert.equal(h.current.clear, clear);
    assert.equal(h.current.toggle, toggle);
    h.unmount();
  });
});

describe('archive deletion', () => {
  function setup() {
    const deleted: number[][] = [];
    let afterDelete = 0;
    const h = renderHook(() =>
      useArchiveDeletion(
        (ids) => deleted.push(ids),
        () => {
          afterDelete++;
        }
      )
    );
    return { h, deleted, afterDeleteCount: () => afterDelete };
  }

  test('a request opens the modal and deletes nothing until confirmed', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.request([4, 5]));
    assert.equal(h.current.showModal, true);
    assert.equal(h.current.targetCount, 2);
    assert.deepEqual(deleted, []);
    assert.equal(afterDeleteCount(), 0);
    h.unmount();
  });

  test('confirm deletes exactly the requested ids, resets the target and closes the modal', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.request([4, 5]));
    actSync(() => h.current.confirm());
    assert.deepEqual(deleted, [[4, 5]]);
    assert.equal(afterDeleteCount(), 1);
    assert.equal(h.current.showModal, false);
    assert.equal(h.current.targetCount, 0);
    actSync(() => h.current.confirm());
    assert.deepEqual(deleted, [[4, 5]]);
    assert.equal(afterDeleteCount(), 1);
    h.unmount();
  });

  test('cancelling keeps the delete callback silent', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.request([9]));
    actSync(() => h.current.setShowModal(false));
    assert.equal(h.current.showModal, false);
    assert.deepEqual(deleted, []);
    assert.equal(afterDeleteCount(), 0);
    h.unmount();
  });

  test('confirm without a prior request deletes nothing', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.confirm());
    assert.deepEqual(deleted, []);
    assert.equal(afterDeleteCount(), 0);
    h.unmount();
  });

  test('do-not-ask-again persists and later requests delete without a modal', () => {
    const { h, deleted, afterDeleteCount } = setup();
    actSync(() => h.current.changeDoNotAskAgain(true));
    assert.equal(h.current.doNotAskAgain, true);
    assert.equal(
      localStorage.getItem('fen-history-skip-delete-confirm'),
      'true'
    );
    actSync(() => h.current.request([1]));
    assert.deepEqual(deleted, [[1]]);
    assert.equal(afterDeleteCount(), 1);
    assert.equal(h.current.showModal, false);
    actSync(() => h.current.changeDoNotAskAgain(false));
    assert.equal(
      localStorage.getItem('fen-history-skip-delete-confirm'),
      'false'
    );
    actSync(() => h.current.request([2]));
    assert.equal(h.current.showModal, true);
    assert.deepEqual(deleted, [[1]]);
    h.unmount();
  });

  test('only the exact stored string "true" skips the confirmation', () => {
    for (const [stored, expected] of [
      ['true', true],
      ['TRUE', false],
      ['1', false],
      ['', false],
      ['false', false]
    ] as const) {
      localStorage.setItem('fen-history-skip-delete-confirm', stored);
      const { h } = setup();
      assert.equal(h.current.doNotAskAgain, expected, stored);
      h.unmount();
    }
  });
});

describe('history stats', () => {
  const active = [
    card(1, { isFavorite: true, tags: ['endgame'] }),
    card(2),
    card(3, { isFavorite: true, fen: FEN_B })
  ];
  const archived = [card(4, { tags: ['study', 'endgame'] })];

  test('counts are exact and favorites are derived from active entries only', () => {
    const h = renderHook(() => useHistoryStats(active, archived, {}));
    assert.deepEqual(h.current.counts, { active: 3, favorites: 2, archive: 1 });
    assert.deepEqual(
      h.current.favoritesData.map(({ id }) => id).sort(),
      [1, 3]
    );
    h.unmount();
  });

  test('known tags merge both lists without duplicates', () => {
    const h = renderHook(() => useHistoryStats(active, archived, {}));
    assert.deepEqual([...h.current.knownTags].sort(), ['endgame', 'study']);
    h.unmount();
  });

  test('favorite filters narrow the favorites list but not the counts', () => {
    const h = renderHook(
      (filters: { tag?: string }) => useHistoryStats(active, archived, filters),
      {}
    );
    h.rerender({ tag: 'endgame' });
    assert.deepEqual(
      h.current.favoritesData.map(({ id }) => id),
      [1]
    );
    assert.deepEqual(h.current.counts, { active: 3, favorites: 2, archive: 1 });
    h.unmount();
  });

  test('empty inputs give zero counts and no tags', () => {
    const h = renderHook(() => useHistoryStats([], [], {}));
    assert.deepEqual(h.current.counts, { active: 0, favorites: 0, archive: 0 });
    assert.deepEqual(h.current.favoritesData, []);
    assert.deepEqual(h.current.knownTags, []);
    h.unmount();
  });
});

interface FakeAnchor {
  href: string;
  download: string;
  rel: string;
  click: () => void;
}

function downloads() {
  const saved: { name: string; blob: Blob }[] = [];
  const blobs: Blob[] = [];
  const revoked: string[] = [];
  stubProperty(URL, 'createObjectURL', (blob: Blob) => {
    blobs.push(blob);
    return `blob:${blobs.length}`;
  });
  stubProperty(URL, 'revokeObjectURL', (url: string) => {
    revoked.push(url);
  });
  const body = {
    appended: [] as FakeAnchor[],
    appendChild(link: FakeAnchor) {
      this.appended.push(link);
    },
    contains(link: FakeAnchor) {
      return this.appended.includes(link);
    },
    removeChild(link: FakeAnchor) {
      this.appended.splice(this.appended.indexOf(link), 1);
    }
  };
  stubGlobal(
    'document',
    Object.assign(new EventTarget(), {
      body,
      createElement: (): FakeAnchor => ({
        href: '',
        download: '',
        rel: '',
        click() {
          const index = Number(this.href.slice('blob:'.length)) - 1;
          saved.push({ name: this.download, blob: blobs[index] as Blob });
        }
      })
    })
  );
  return { saved, revoked };
}

describe('history transfer', () => {
  const entries = [card(1), card(2, { fen: FEN_B }), card(3, { fen: FEN_C })];

  function setup(selected: number[] = []) {
    const imported: ActiveHistoryEntry[][] = [];
    const h = renderHook(() =>
      useHistoryTransfer({
        entries,
        selectedIds: new Set(selected),
        onImport: (list) => imported.push(list)
      })
    );
    return { h, imported };
  }

  const fileOf = (content: string) =>
    new File([content], 'history.json', { type: 'application/json' });

  test('a bare array is imported like the envelope', async () => {
    const { h, imported } = setup();
    await actAsync(() =>
      h.current.importHistoryFile(
        fileOf(JSON.stringify([{ id: 5, fen: FEN_A }]))
      )
    );
    assert.equal(h.current.statusMessage, 'Imported 1 positions.');
    assert.deepStrictEqual(
      imported.map((list) => list.map(({ id, fen }) => ({ id, fen }))),
      [[{ id: 5, fen: FEN_A }]]
    );
    h.unmount();
  });

  test('exporting without a selection writes every entry in the versioned envelope', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved, revoked } = downloads();
    const { h } = setup();
    actSync(() => h.current.exportHistory());
    assert.equal(saved.length, 1);
    assert.equal(saved[0]?.name, 'chessviewer-history.json');
    assert.equal(saved[0]?.blob.type, 'application/json');
    assert.deepEqual(JSON.parse((await saved[0]?.blob.text()) ?? ''), {
      app: 'chessviewer-history',
      version: 1,
      entries: JSON.parse(JSON.stringify(entries))
    });
    assert.equal(h.current.statusMessage, 'Exported 3 positions.');
    assert.deepEqual(revoked, []);
    t.mock.timers.tick(100);
    assert.deepEqual(revoked, ['blob:1']);
    h.unmount();
  });

  test('exporting with a selection writes only the selected entries', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const { h } = setup([3, 1, 99]);
    actSync(() => h.current.exportHistory());
    const payload = JSON.parse((await saved[0]?.blob.text()) ?? '') as {
      entries: { id: number }[];
    };
    assert.deepEqual(
      payload.entries.map(({ id }) => id),
      [1, 3]
    );
    assert.equal(h.current.statusMessage, 'Exported 2 positions.');
    h.unmount();
  });

  test('a single selected entry is exported on its own', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const { h } = setup([2]);
    actSync(() => h.current.exportHistory());
    const payload = JSON.parse((await saved[0]?.blob.text()) ?? '') as {
      entries: { id: number }[];
    };
    assert.deepEqual(
      payload.entries.map(({ id }) => id),
      [2]
    );
    assert.equal(h.current.statusMessage, 'Exported 1 positions.');
    h.unmount();
  });

  test('an export file imports back through the sanitizer unchanged', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const exporter = setup();
    actSync(() => exporter.h.current.exportHistory());
    const text = (await saved[0]?.blob.text()) ?? '';
    const importer = setup();
    await actAsync(() => importer.h.current.importHistoryFile(fileOf(text)));
    assert.equal(importer.h.current.statusMessage, 'Imported 3 positions.');
    assert.deepEqual(
      importer.imported[0]?.map(({ id, fen, isFavorite }) => [
        id,
        fen,
        isFavorite
      ]),
      [
        [1, FEN_A, false],
        [2, FEN_B, false],
        [3, FEN_C, false]
      ]
    );
    exporter.h.unmount();
    importer.h.unmount();
  });

  test('hostile JSON never reaches onImport and reports a precise message', async () => {
    const invalid = 'That file is not a valid history export.';
    const none = 'No valid positions were found in that file.';
    const cases: [string, string][] = [
      ['{not json', invalid],
      ['', invalid],
      ['null', none],
      ['42', none],
      ['"entries"', none],
      ['[]', none],
      ['{}', none],
      ['{"entries":"x"}', none],
      [
        '{"entries":{"0":{"id":1,"fen":"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"}}}',
        none
      ],
      [
        '[null,1,"x",[],{"id":"1","fen":"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"}]',
        none
      ],
      ['[{"id":1.5,"fen":"8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1"}]', none],
      ['[{"id":1,"fen":"<script>alert(1)</script>"}]', none],
      ['[{"id":1,"fen":"not a fen"}]', none],
      ['{"__proto__":{"entries":[]},"entries":[{"id":1}]}', none]
    ];
    for (const [content, message] of cases) {
      const { h, imported } = setup();
      await actAsync(() => h.current.importHistoryFile(fileOf(content)));
      assert.equal(h.current.statusMessage, message, content);
      assert.deepEqual(imported, [], content);
      h.unmount();
    }
  });

  test('invalid entries are dropped while valid ones in the same file are kept', async () => {
    const { h, imported } = setup();
    const content = JSON.stringify({
      entries: [
        { id: 1, fen: 'garbage' },
        { id: 2, fen: FEN_B, isFavorite: true, source: 'hacked' },
        { id: Number.MAX_SAFE_INTEGER + 2, fen: FEN_B }
      ]
    });
    await actAsync(() => h.current.importHistoryFile(fileOf(content)));
    assert.deepEqual(
      imported[0]?.map(({ id, isFavorite, source }) => [
        id,
        isFavorite,
        source
      ]),
      [[2, true, 'manual']]
    );
    assert.equal(h.current.statusMessage, 'Imported 1 positions.');
    h.unmount();
  });

  test('a file over 64 MB is rejected before it is read, exactly 64 MB is read', async () => {
    const sized = (size: number, content: string) =>
      Object.defineProperty(fileOf(content), 'size', { value: size });
    const limit = 64 * 1024 * 1024;
    const { h, imported } = setup();
    const read = mock.method(File.prototype, 'text');
    await actAsync(() => h.current.importHistoryFile(sized(limit + 1, '[]')));
    assert.equal(h.current.statusMessage, 'History files can be up to 64 MB.');
    assert.equal(read.mock.callCount(), 0);
    await actAsync(() => h.current.importHistoryFile(sized(limit, '[]')));
    assert.equal(read.mock.callCount(), 1);
    assert.equal(
      h.current.statusMessage,
      'No valid positions were found in that file.'
    );
    assert.deepEqual(imported, []);
    h.unmount();
  });

  test('a file that cannot be read reports the invalid-file message', async () => {
    const { h, imported } = setup();
    const unreadable = fileOf('[]');
    Object.defineProperty(unreadable, 'text', {
      value: () => Promise.reject(new Error('disk gone'))
    });
    await actAsync(() => h.current.importHistoryFile(unreadable));
    assert.equal(
      h.current.statusMessage,
      'That file is not a valid history export.'
    );
    assert.deepEqual(imported, []);
    h.unmount();
  });
});

const NOW = 1_700_000_000_000;
const DAY = 86_400_000;
const NINETY_DAYS = 90 * DAY;

function fresh(
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry {
  return card(id, {
    createdAt: NOW - 1000 + id,
    lastActiveAt: NOW - 1000 + id,
    ...extra
  });
}

function storedCards(): ActiveHistoryEntry[] {
  return JSON.parse(
    localStorage.getItem('fen-history') ?? '[]'
  ) as ActiveHistoryEntry[];
}

function seedStore(cards: ActiveHistoryEntry[]) {
  rememberPersisted(cards);
  rememberLatestCards(cards);
  localStorage.setItem('fen-history', JSON.stringify(cards));
}

const settle = () => actAsync(nextTask);

describe('history store', () => {
  test('cards are hydrated from the seeded cache and stored cards are merged in', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    const local = fresh(1);
    const other = fresh(2, { fen: FEN_B });
    rememberPersisted([local]);
    rememberLatestCards([local]);
    localStorage.setItem('fen-history', JSON.stringify([local, other]));
    const h = renderHook(() => useHistoryStore());
    assert.equal(h.current.isHydrated, true);
    assert.deepEqual(
      h.current.cards.map(({ id }) => id),
      [1]
    );
    await settle();
    assert.deepEqual(
      h.current.cards.map(({ id }) => id),
      [2, 1]
    );
    h.unmount();
  });

  test('a change is written once, only after the 500 ms debounce', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    t.mock.timers.tick(499);
    await settle();
    assert.deepEqual(
      storedCards().map(({ id }) => id),
      [1]
    );
    t.mock.timers.tick(1);
    await settle();
    assert.deepEqual(
      storedCards()
        .map(({ id }) => id)
        .sort(),
      [1, 2]
    );
    h.unmount();
  });

  test('rapid changes restart the debounce and persist only the last state', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    t.mock.timers.tick(400);
    actSync(() =>
      h.current.setCards((prev) => [fresh(3, { fen: FEN_C }), ...prev])
    );
    t.mock.timers.tick(400);
    await settle();
    assert.deepEqual(
      storedCards().map(({ id }) => id),
      [1]
    );
    t.mock.timers.tick(100);
    await settle();
    assert.deepEqual(
      storedCards()
        .map(({ id }) => id)
        .sort(),
      [1, 2, 3]
    );
    h.unmount();
  });

  test('unmounting cancels the pending write', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    h.unmount();
    t.mock.timers.tick(5000);
    await settle();
    assert.deepEqual(
      storedCards().map(({ id }) => id),
      [1]
    );
  });

  test('save writes immediately without waiting for the debounce', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    h.current.save([fresh(1), fresh(2, { fen: FEN_B })]);
    await settle();
    assert.deepEqual(
      storedCards()
        .map(({ id }) => id)
        .sort(),
      [1, 2]
    );
    h.unmount();
  });

  test('hydration archives stale non-favorites automatically and keeps favorites', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    const stale = fresh(1, { lastActiveAt: NOW - NINETY_DAYS - 1 });
    const edge = fresh(2, { fen: FEN_B, lastActiveAt: NOW - NINETY_DAYS + 1 });
    const favorite = fresh(3, {
      fen: FEN_C,
      isFavorite: true,
      lastActiveAt: NOW - NINETY_DAYS * 2
    });
    seedStore([stale, edge, favorite]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    const byId = Object.fromEntries(h.current.cards.map((c) => [c.id, c]));
    assert.equal(byId[1]?.state, 'archived');
    assert.equal(byId[1]?.archiveSource, 'auto');
    assert.equal(byId[1]?.archivedAt, NOW);
    assert.equal(byId[2]?.state, undefined);
    assert.equal(byId[3]?.state, undefined);
    h.unmount();
  });

  test('the hourly sweep archives a card that turned 90 days old since hydration', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1, { lastActiveAt: NOW - NINETY_DAYS + 1_800_000 })]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    assert.equal(h.current.cards[0]?.state, undefined);
    actSync(() => t.mock.timers.tick(3_600_000));
    await settle();
    assert.equal(h.current.cards[0]?.state, 'archived');
    assert.equal(h.current.cards[0]?.archiveSource, 'auto');
    h.unmount();
  });

  test('a change announced by another tab reloads storage but keeps unsaved local edits', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    actSync(() =>
      h.current.setCards((prev) => [fresh(2, { fen: FEN_B }), ...prev])
    );
    localStorage.setItem(
      'fen-history',
      JSON.stringify([fresh(1), fresh(3, { fen: FEN_C })])
    );
    announceHistoryChange();
    await settle();
    assert.deepEqual(h.current.cards.map(({ id }) => id).sort(), [1, 2, 3]);
    h.unmount();
  });

  test('after unmount announcements no longer reload storage', async (t) => {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore([fresh(1)]);
    const h = renderHook(() => useHistoryStore());
    await settle();
    h.unmount();
    const reads = mock.method(localStorage, 'getItem');
    announceHistoryChange();
    await settle();
    assert.equal(reads.mock.callCount(), 0);
  });
});

describe('FEN history lifecycle', () => {
  function setup(t: TestContext, cards: ActiveHistoryEntry[]) {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore(cards);
    return renderHook(() => useFENHistory({}, {}));
  }
  const ids = (list: { id: number }[]) => list.map(({ id }) => id);

  test('archive moves entries to the archive and reactivate brings them back', async (t) => {
    const h = setup(t, [
      fresh(1),
      fresh(2, { fen: FEN_B }),
      fresh(3, { fen: FEN_C })
    ]);
    await settle();
    actSync(() => h.current.archiveHistoryEntries([1, 3]));
    assert.deepEqual(ids(h.current.rawHistory), [2]);
    assert.deepEqual(ids(h.current.rawArchive).sort(), [1, 3]);
    assert.equal(h.current.rawArchive[0]?.archiveSource, 'manual');
    t.mock.timers.tick(10);
    actSync(() => h.current.reactivateArchivedEntries([3]));
    assert.deepEqual(ids(h.current.rawHistory).sort(), [2, 3]);
    assert.deepEqual(ids(h.current.rawArchive), [1]);
    const revived = h.current.rawHistory.find((c) => c.id === 3);
    assert.equal(revived?.state, undefined);
    assert.equal(revived?.archivedAt, undefined);
    assert.equal(revived?.lastActiveAt, NOW + 10);
    h.unmount();
  });

  test('deleting from the archive removes the entry from every list and is not undone by reload', async (t) => {
    const h = setup(t, [fresh(1), fresh(2, { fen: FEN_B })]);
    await settle();
    actSync(() => h.current.archiveHistoryEntries([1]));
    actSync(() => h.current.deleteFromArchive([1]));
    assert.deepEqual(ids(h.current.rawArchive), []);
    assert.deepEqual(ids(h.current.rawHistory), [2]);
    t.mock.timers.tick(500);
    await settle();
    const stored = storedCards().find((c) => c.id === 1);
    assert.equal(stored?.state, 'deleted');
    h.unmount();
  });

  test('lifecycle changes ignore unknown ids and entries already in the target state', async (t) => {
    const h = setup(t, [fresh(1), fresh(2, { fen: FEN_B })]);
    await settle();
    const before = h.current.rawHistory;
    actSync(() => h.current.reactivateArchivedEntries([1, 2, 99]));
    assert.deepEqual(h.current.rawHistory, before);
    actSync(() => h.current.archiveHistoryEntries([]));
    assert.deepEqual(h.current.rawHistory, before);
    h.unmount();
  });

  test('setFavorite toggles only the listed ids and is a no-op when the value already matches', async (t) => {
    const h = setup(t, [fresh(1), fresh(2, { fen: FEN_B, isFavorite: true })]);
    await settle();
    const untouched = h.current.rawHistory.find((c) => c.id === 2);
    actSync(() => h.current.setFavorite([1, 2], true));
    assert.deepEqual(
      h.current.rawHistory.map(({ id, isFavorite }) => [id, isFavorite]).sort(),
      [
        [1, true],
        [2, true]
      ]
    );
    assert.equal(
      h.current.rawHistory.find((c) => c.id === 2),
      untouched
    );
    actSync(() => h.current.setFavorite([2], false));
    assert.deepEqual(
      h.current.rawHistory.map(({ id, isFavorite }) => [id, isFavorite]).sort(),
      [
        [1, true],
        [2, false]
      ]
    );
    h.unmount();
  });

  test('updateMeta replaces title, note and tags with sanitized values', async (t) => {
    const h = setup(t, [fresh(1, { title: 'old', note: 'n', tags: ['x'] })]);
    await settle();
    actSync(() =>
      h.current.updateMeta(1, { title: '  New  ', tags: ['a', 'A', 'b'] })
    );
    const updated = h.current.rawHistory[0];
    assert.equal(updated?.title, 'New');
    assert.equal(updated?.note, undefined);
    assert.deepEqual(updated?.tags, ['a', 'b']);
    h.unmount();
  });

  test('importEntries merges new positions and folds duplicates into the existing entry', async (t) => {
    const h = setup(t, [fresh(1)]);
    await settle();
    actSync(() =>
      h.current.importEntries([
        fresh(50, { title: 'Imported duplicate' }),
        fresh(51, { fen: FEN_B })
      ])
    );
    assert.equal(h.current.rawHistory.length, 2);
    assert.equal(
      h.current.rawHistory.find((c) => c.fen === FEN_A)?.title,
      'Imported duplicate'
    );
    assert.equal(
      h.current.rawHistory.some((c) => c.fen === FEN_B),
      true
    );
    h.unmount();
  });

  test('filters apply to the derived lists while raw lists stay complete', async (t) => {
    const cards = [fresh(1, { tags: ['keep'] }), fresh(2, { fen: FEN_B })];
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore(cards);
    const h = renderHook(
      (filters: { tag?: string }) => useFENHistory(filters, {}),
      {}
    );
    await settle();
    assert.deepEqual(ids(h.current.fenHistory), [2, 1]);
    h.rerender({ tag: 'keep' });
    assert.deepEqual(ids(h.current.fenHistory), [1]);
    assert.deepEqual(ids(h.current.rawHistory).sort(), [1, 2]);
    h.unmount();
  });
});

describe('draft autosave', () => {
  function setup(
    t: TestContext,
    options: {
      hydrated?: boolean;
      fen?: string;
      cards?: ActiveHistoryEntry[];
    } = {}
  ) {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW });
    const documentFake = stubGlobal(
      'document',
      Object.assign(new EventTarget(), { hidden: false })
    );
    const windowFake = stubGlobal('window', new EventTarget());
    const updates: ((cards: ActiveHistoryEntry[]) => ActiveHistoryEntry[])[] =
      [];
    const saved: ActiveHistoryEntry[][] = [];
    const flushed: unknown[] = [];
    const cardsRef = { current: options.cards ?? [] };
    const hydratedRef = { current: options.hydrated ?? true };
    const h = renderHook(
      (fen: string) =>
        useDraftAutosave({
          fen,
          cardsRef,
          hydratedRef,
          setCards: (next) => {
            if (typeof next === 'function') updates.push(next);
            else flushed.push(next);
          },
          save: (cards) => saved.push(cards)
        }),
      options.fen ?? FEN_A
    );
    return {
      h,
      updates,
      saved,
      flushed,
      documentFake,
      windowFake,
      hydratedRef,
      cardsRef
    };
  }

  test('saveManualFen records a manual position through the state updater', (t) => {
    const { h, updates } = setup(t);
    actSync(() => h.current.saveManualFen(FEN_B));
    assert.equal(updates.length, 1);
    const [entry, ...rest] = updates[0]?.([]) ?? [];
    assert.equal(rest.length, 0);
    assert.equal(entry?.fen, FEN_B);
    assert.equal(entry?.source, 'manual');
    h.unmount();
  });

  test('saveManualFen ignores invalid positions', (t) => {
    const { h, updates } = setup(t);
    actSync(() => h.current.saveManualFen('not a fen'));
    actSync(() => h.current.saveManualFen(''));
    assert.equal(updates.length, 0);
    h.unmount();
  });

  test('a drag is recorded 3000 ms after the last notification using the latest fen', (t) => {
    const { h, updates } = setup(t);
    actSync(() => h.current.notifyDragAction());
    t.mock.timers.tick(2999);
    assert.equal(updates.length, 0);
    h.rerender(FEN_C);
    actSync(() => h.current.notifyDragAction());
    t.mock.timers.tick(2999);
    assert.equal(updates.length, 0);
    t.mock.timers.tick(1);
    assert.equal(updates.length, 1);
    const [entry] = updates[0]?.([]) ?? [];
    assert.equal(entry?.fen, FEN_C);
    assert.equal(entry?.source, 'drag');
    h.unmount();
  });

  test('unmounting with a pending drag saves it once and cancels the timer', (t) => {
    const { h, updates, saved } = setup(t);
    actSync(() => h.current.notifyDragAction());
    h.unmount();
    assert.equal(saved.length, 1);
    assert.deepEqual(
      saved[0]?.map(({ fen, source }) => [fen, source]),
      [[FEN_A, 'drag']]
    );
    t.mock.timers.tick(10_000);
    assert.equal(updates.length, 0);
  });

  test('unmounting without a pending drag saves nothing', (t) => {
    const { h, saved } = setup(t);
    h.unmount();
    assert.deepEqual(saved, []);
  });

  test('unmounting before hydration discards the pending drag instead of saving', (t) => {
    const { h, saved, updates } = setup(t, { hydrated: false });
    actSync(() => h.current.notifyDragAction());
    h.unmount();
    assert.deepEqual(saved, []);
    t.mock.timers.tick(10_000);
    assert.equal(updates.length, 0);
  });

  test('pagehide flushes a pending drag into state and storage', (t) => {
    const { h, saved, flushed, windowFake } = setup(t);
    actSync(() => h.current.notifyDragAction());
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.equal(flushed.length, 1);
    assert.equal(saved.length, 1);
    assert.equal(saved[0], flushed[0]);
    h.unmount();
  });

  test('pagehide without a pending drag saves the current cards', (t) => {
    const cards = [fresh(1)];
    const { h, saved, flushed, windowFake } = setup(t, { cards });
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(flushed, []);
    assert.equal(saved.length, 1);
    assert.equal(saved[0], cards);
    h.unmount();
  });

  test('pagehide before hydration saves nothing', (t) => {
    const { h, saved, windowFake } = setup(t, { hydrated: false });
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(saved, []);
    h.unmount();
  });

  test('visibilitychange flushes only when the document is hidden', (t) => {
    const { h, saved, documentFake } = setup(t);
    documentFake.dispatchEvent(new Event('visibilitychange'));
    assert.equal(saved.length, 0);
    documentFake.hidden = true;
    documentFake.dispatchEvent(new Event('visibilitychange'));
    assert.equal(saved.length, 1);
    h.unmount();
  });

  test('listeners are removed on unmount', (t) => {
    const { h, saved, documentFake, windowFake } = setup(t);
    h.unmount();
    documentFake.hidden = true;
    documentFake.dispatchEvent(new Event('visibilitychange'));
    windowFake.dispatchEvent(new Event('pagehide'));
    assert.deepEqual(saved, []);
  });
});

describe('history page controller', () => {
  const FAIRY = '8/8/8/3k4/8/4K3/3C4/8 w - - 0 1';

  async function setup(
    t: TestContext,
    cards: ActiveHistoryEntry[] = [
      fresh(1),
      fresh(2, { fen: FEN_B, isFavorite: true }),
      fresh(3, { fen: FEN_C })
    ]
  ) {
    t.mock.timers.enable({
      apis: ['setTimeout', 'setInterval', 'Date'],
      now: NOW
    });
    seedStore(cards);
    const events = new EventTarget();
    const back = mock.fn();
    stubGlobal(
      'window',
      Object.assign(events, { history: { back }, localStorage })
    );
    const navigations: string[] = [];
    stubGlobal('location', { pathname: '/history' });
    stubGlobal('history', {
      pushState: (_state: unknown, _title: string, url: string) => {
        navigations.push(url);
      }
    });
    const h = renderHookWithin(BoardAppearanceProvider, useFENHistoryPage);
    await settle();
    const escape = () =>
      actSync(() => {
        events.dispatchEvent(
          Object.assign(new Event('keydown'), { key: 'Escape' })
        );
      });
    return { h, back, navigations, escape };
  }

  const ids = (list: { id: number }[]) => list.map(({ id }) => id).sort();

  test('tabs expose the matching data and totals', async (t) => {
    const { h } = await setup(t);
    assert.equal(h.current.activeTab, 'active');
    assert.deepEqual(ids(h.current.currentData), [1, 2, 3]);
    assert.equal(h.current.totalForTab, 3);
    actSync(() => h.current.setActiveTab('favorites'));
    assert.deepEqual(ids(h.current.currentData), [2]);
    assert.equal(h.current.totalForTab, 1);
    actSync(() => h.current.setActiveTab('archive'));
    assert.deepEqual(h.current.currentData, []);
    assert.equal(h.current.totalForTab, 0);
    assert.deepEqual(h.current.counts, { active: 3, favorites: 1, archive: 0 });
    h.unmount();
  });

  test('filters are kept per tab', async (t) => {
    const { h } = await setup(t, [
      fresh(1, { tags: ['a'] }),
      fresh(2, { fen: FEN_B, isFavorite: true, tags: ['b'] })
    ]);
    actSync(() => h.current.setActiveFilters({ tag: 'a' }));
    assert.deepEqual(ids(h.current.currentData), [1]);
    actSync(() => h.current.setActiveTab('favorites'));
    assert.deepEqual(h.current.activeFilters, {});
    assert.deepEqual(ids(h.current.currentData), [2]);
    actSync(() => h.current.setActiveFilters({ tag: 'zzz' }));
    assert.deepEqual(ids(h.current.currentData), []);
    actSync(() => h.current.setActiveTab('active'));
    assert.deepEqual(h.current.activeFilters, { tag: 'a' });
    h.unmount();
  });

  test('switching tabs clears the selection', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleSelect(1));
    actSync(() => h.current.handleSelect(3));
    assert.deepEqual([...h.current.selectedIds].sort(), [1, 3]);
    actSync(() => h.current.setActiveTab('favorites'));
    assert.deepEqual([...h.current.selectedIds], []);
    actSync(() => h.current.setActiveTab('active'));
    assert.deepEqual([...h.current.selectedIds], []);
    h.unmount();
  });

  test('loading a position navigates to the matching editor with an encoded hash', async (t) => {
    const { h, navigations } = await setup(t);
    actSync(() => h.current.handleLoad(FEN_A));
    actSync(() => h.current.handleLoad(FAIRY));
    assert.deepEqual(navigations, [
      `/#position=${encodeURIComponent(FEN_A)}`,
      `/fairy-chess#position=${encodeURIComponent(FAIRY)}`
    ]);
    h.unmount();
  });

  test('deleting from the active tab archives; deleting from the archive tab asks first', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleDelete(1));
    assert.deepEqual(ids(h.current.currentData), [2, 3]);
    assert.equal(h.current.showDeleteModal, false);
    actSync(() => h.current.setActiveTab('archive'));
    assert.deepEqual(ids(h.current.currentData), [1]);
    actSync(() => h.current.handleDelete(1));
    assert.equal(h.current.showDeleteModal, true);
    assert.equal(h.current.deleteTargetCount, 1);
    assert.deepEqual(ids(h.current.currentData), [1]);
    actSync(() => h.current.handleConfirmDelete());
    assert.deepEqual(h.current.currentData, []);
    assert.equal(h.current.showDeleteModal, false);
    assert.deepEqual(h.current.counts, { active: 2, favorites: 1, archive: 0 });
    h.unmount();
  });

  test('a bulk delete from the archive removes the selection and deselects it', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleSelect(1));
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleBulkArchive());
    assert.deepEqual([...h.current.selectedIds], []);
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleSelectAll());
    assert.deepEqual([...h.current.selectedIds].sort(), [1, 2]);
    actSync(() => h.current.handleBulkDelete());
    assert.equal(h.current.deleteTargetCount, 2);
    actSync(() => h.current.handleConfirmDelete());
    assert.deepEqual(h.current.currentData, []);
    assert.deepEqual([...h.current.selectedIds], []);
    h.unmount();
  });

  test('bulk archive archives exactly the selection and clears it', async (t) => {
    const { h, back, escape } = await setup(t);
    actSync(() => h.current.handleSelect(3));
    actSync(() => h.current.handleBulkArchive());
    assert.deepEqual(ids(h.current.currentData), [1, 2]);
    assert.deepEqual([...h.current.selectedIds], []);
    escape();
    assert.equal(back.mock.callCount(), 1);
    h.unmount();
  });

  test('bulk favorite favorites a mixed selection and unfavorites a fully favorite one', async (t) => {
    const { h } = await setup(t);
    const favorites = () =>
      h.current.currentData
        .filter((entry) => entry.isFavorite)
        .map(({ id }) => id)
        .sort();
    actSync(() => h.current.handleSelect(1));
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleBulkFavorite());
    assert.deepEqual(favorites(), [1, 2]);
    actSync(() => h.current.handleBulkFavorite());
    assert.deepEqual(favorites(), []);
    h.unmount();
  });

  test('toggling a favorite flips one entry and ignores unknown ids', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleToggleFavorite(1));
    actSync(() => h.current.handleToggleFavorite(2));
    actSync(() => h.current.handleToggleFavorite(99));
    assert.deepEqual(
      h.current.currentData
        .map(({ id, isFavorite }) => [id, isFavorite])
        .sort(),
      [
        [1, true],
        [2, false],
        [3, false]
      ]
    );
    h.unmount();
  });

  test('reactivating returns to the active tab with the entry back in it', async (t) => {
    const { h } = await setup(t);
    actSync(() => h.current.handleDelete(1));
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleReactivate(1));
    assert.equal(h.current.activeTab, 'active');
    assert.deepEqual(ids(h.current.currentData), [1, 2, 3]);
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleBulkArchive());
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleSelectAll());
    actSync(() => h.current.handleBulkReactivate());
    assert.equal(h.current.activeTab, 'active');
    assert.deepEqual(ids(h.current.currentData), [1, 2, 3]);
    h.unmount();
  });

  test('the editor opens for active and archived entries, saves metadata and closes', async (t) => {
    const { h } = await setup(t);
    const editing = () => h.current.editingEntry;
    assert.equal(editing(), null);
    actSync(() => h.current.handleEdit(2));
    assert.equal(editing()?.id, 2);
    actSync(() => h.current.handleSaveMeta(2, { title: 'Saved' }));
    assert.equal(editing()?.title, 'Saved');
    actSync(() => h.current.handleDelete(2));
    assert.equal(editing()?.state, 'archived');
    actSync(() => h.current.closeEditor());
    assert.equal(editing(), null);
    actSync(() => h.current.handleEdit(404));
    assert.equal(editing(), null);
    h.unmount();
  });

  test('importing a file adds the positions and shows the active tab', async (t) => {
    const { h } = await setup(t, [fresh(1)]);
    actSync(() => h.current.setActiveTab('favorites'));
    const file = new File(
      [JSON.stringify({ entries: [{ id: 77, fen: FEN_B }] })],
      'in.json'
    );
    await actAsync(() => h.current.handleImportFile(file));
    assert.equal(h.current.activeTab, 'active');
    assert.equal(h.current.statusMessage, 'Imported 1 positions.');
    assert.equal(
      h.current.currentData.some((entry) => entry.fen === FEN_B),
      true
    );
    assert.equal(h.current.currentData.length, 2);
    h.unmount();
  });

  test('exporting uses the visible tab data', async (t) => {
    const { h } = await setup(t);
    const { saved } = downloads();
    actSync(() => h.current.setActiveTab('favorites'));
    actSync(() => h.current.handleExport());
    const payload = JSON.parse((await saved[0]?.blob.text()) ?? '') as {
      entries: { id: number }[];
    };
    assert.deepEqual(
      payload.entries.map(({ id }) => id),
      [2]
    );
    assert.equal(h.current.statusMessage, 'Exported 1 positions.');
    h.unmount();
  });

  test('escape closes the editor, then the modal, then the selection, then leaves the page', async (t) => {
    const { h, back, escape } = await setup(t);
    actSync(() => h.current.handleDelete(2));
    actSync(() => h.current.setActiveTab('archive'));
    actSync(() => h.current.handleSelect(2));
    actSync(() => h.current.handleDelete(2));
    actSync(() => h.current.handleEdit(2));
    assert.equal(h.current.showDeleteModal, true);
    assert.equal(h.current.editingEntry?.id, 2);
    assert.equal(h.current.selectedIds.size, 1);
    escape();
    assert.equal(h.current.editingEntry, null);
    assert.equal(h.current.showDeleteModal, true);
    assert.equal(h.current.selectedIds.size, 1);
    escape();
    assert.equal(h.current.showDeleteModal, false);
    assert.equal(h.current.selectedIds.size, 1);
    escape();
    assert.equal(h.current.selectedIds.size, 0);
    assert.equal(back.mock.callCount(), 0);
    escape();
    assert.equal(back.mock.callCount(), 1);
    h.unmount();
  });
});

interface FetchCall {
  url: string;
  body: Record<string, unknown>;
}

function stubFetch(
  handler: (call: FetchCall) => Promise<Response> | Response
): FetchCall[] {
  const calls: FetchCall[] = [];
  mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const call = {
      url,
      body: JSON.parse(String(init.body)) as Record<string, unknown>
    };
    calls.push(call);
    return handler(call);
  });
  return calls;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

const hit = (found: boolean, url: string) => ({ found, url });

const FUNCTIONS = 'https://test.supabase.co/functions/v1';

describe('manual database links', () => {
  test('PDB links encode every piece with its German letter and square', () => {
    assert.equal(
      buildPdbUrl(FEN_A),
      "https://pdb.dieschwalbe.de/search.jsp?expression=POSITION%3D'sKd5%20wKe3%20wDd2'"
    );
  });

  test('PDB links mark pieces without a PDB letter with a question mark', () => {
    assert.equal(
      buildPdbUrl('8/8/8/3k4/8/4K3/3C4/8 w - - 0 1'),
      "https://pdb.dieschwalbe.de/search.jsp?expression=POSITION%3D'sKd5%20wKe3%20w%3Fd2'"
    );
  });

  test('PDB links of an empty board carry an empty expression', () => {
    assert.equal(
      buildPdbUrl('8/8/8/8/8/8/8/8'),
      "https://pdb.dieschwalbe.de/search.jsp?expression=POSITION%3D''"
    );
  });

  test('YACPDB links embed the escaped board in URL-safe base64', () => {
    assert.equal(
      buildYacpdbUrl(FEN_A),
      'https://www.yacpdb.org/#search/OFwvOFwvOFwvM2s0XC84XC80SzNcLzNRNFwvOC8vLy8vLy8vLy8vLy8vMS8xLzEvMA==/1'
    );
  });

  test('YACPDB links encode non-ASCII text as UTF-8 and replace slashes with stars', () => {
    assert.equal(
      buildYacpdbUrl('8\u00ff'),
      'https://www.yacpdb.org/#search/OMO*Ly8vLy8vLy8vLy8vLy8xLzEvMS8w/1'
    );
  });

  test('the provider switch picks the matching builder', () => {
    assert.equal(buildManualDatabaseUrl('pdb', FEN_A), buildPdbUrl(FEN_A));
    assert.equal(
      buildManualDatabaseUrl('yacpdb', FEN_A),
      buildYacpdbUrl(FEN_A)
    );
  });
});

interface TurnstileOptions {
  sitekey: string;
  execution: string;
  appearance: string;
  callback: (token: string) => void;
  'error-callback': () => void;
  'expired-callback': () => void;
}

describe('human verification and protected database search', () => {
  const widget = { options: null as TurnstileOptions | null };
  const SEARCH_OK = {
    lichess: hit(true, 'https://lichess.org/analysis/found'),
    chessdb: hit(false, 'https://www.chessdb.cn/found')
  };

  function turnstile(onExecute: () => void = () => {}) {
    const renders: unknown[] = [];
    const resets: string[] = [];
    const executes: string[] = [];
    const containers = new Map<string, { id: string; style: object }>();
    stubGlobal(
      'document',
      Object.assign(new EventTarget(), {
        head: { appendChild: () => {} },
        body: {
          appendChild: (element: { id: string; style: object }) => {
            containers.set(element.id, element);
          }
        },
        getElementById: (id: string) => containers.get(id) ?? null,
        createElement: () => ({ id: '', style: {} })
      })
    );
    stubProperty(globalThis.window, 'turnstile', {
      render: (_container: unknown, options: TurnstileOptions) => {
        widget.options = options;
        renders.push(options.sitekey);
        return 'widget-1';
      },
      reset: (id: string) => resets.push(id),
      execute: (id: string) => {
        executes.push(id);
        onExecute();
      }
    });
    return { renders, resets, executes, containers };
  }

  const withSiteKey = () =>
    stubProperty(
      Reflect.get(globalThis, '__VITE_TEST_ENV__') as object,
      'VITE_TURNSTILE_SITE_KEY',
      'site-key'
    );

  const token = () => widget.options?.callback('human-token');

  test('without a configured site key verification fails and a protected search reports it', async (t) => {
    captureConsole(t, 'error');
    const { renders, executes } = turnstile();
    const calls = stubFetch(() =>
      json({ message: 'verification_required' }, 403)
    );
    await assert.rejects(searchPositionDatabases(FEN_A), {
      message: 'verification_required'
    });
    assert.deepEqual(
      calls.map(({ url }) => url),
      [`${FUNCTIONS}/chess-database-search`]
    );
    assert.deepEqual(renders, []);
    assert.deepEqual(executes, []);
  });

  test('a token that never arrives expires after exactly 60 seconds', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    withSiteKey();
    const { renders, resets, executes, containers } = turnstile();
    const calls = stubFetch(() => json({ verified: true }));
    let result: boolean | null = null;
    const pending = verifyHuman().then((value) => {
      result = value;
    });
    await nextTask();
    assert.deepEqual(renders, ['site-key']);
    assert.deepEqual(resets, ['widget-1']);
    assert.deepEqual(executes, ['widget-1']);
    assert.equal(widget.options?.execution, 'execute');
    assert.equal(widget.options?.appearance, 'interaction-only');
    assert.deepEqual([...containers.keys()], ['cv-turnstile-container']);
    t.mock.timers.tick(59_999);
    await nextTask();
    assert.equal(result, null);
    t.mock.timers.tick(1);
    await pending;
    assert.equal(result, false);
    assert.deepEqual(calls, []);
  });

  test('the widget error and expiry callbacks fail the verification without calling the server', async () => {
    withSiteKey();
    for (const event of ['error-callback', 'expired-callback'] as const) {
      const { renders, resets } = turnstile(() => widget.options?.[event]());
      const calls = stubFetch(() => json({ verified: true }));
      assert.equal(await verifyHuman(), false, event);
      assert.deepEqual(renders, [], event);
      assert.deepEqual(resets, ['widget-1'], event);
      assert.deepEqual(calls, [], event);
      mock.restoreAll();
    }
  });

  test('a token the server does not confirm with exactly true fails, and a retry is allowed', async (t) => {
    withSiteKey();
    const log = captureConsole(t, 'error');
    for (const response of [
      () => json({ verified: false }),
      () => json({ verified: 'true' }),
      () => json({}),
      () => json({ message: 'invalid_token' }, 400),
      () => json({ message: 'boom' }, 500),
      () => Promise.reject(new Error('offline'))
    ]) {
      turnstile(token);
      const calls = stubFetch(response);
      assert.equal(await verifyHuman(), false);
      assert.deepEqual(calls, [
        { url: `${FUNCTIONS}/verify-human`, body: { token: 'human-token' } }
      ]);
      mock.restoreAll();
    }
    assert.equal(log().length, 2);
  });

  test('a protected search that stays unverified rejects without a second search request', async (t) => {
    captureConsole(t, 'error');
    withSiteKey();
    turnstile(() => widget.options?.['error-callback']());
    const calls = stubFetch(() =>
      json({ message: 'verification_required' }, 403)
    );
    await assert.rejects(searchPositionDatabases(FEN_A), {
      message: 'verification_required'
    });
    assert.equal(calls.length, 1);
  });

  test('concurrent verifications share one challenge and the result is remembered', async () => {
    withSiteKey();
    const { resets, executes } = turnstile(token);
    const calls = stubFetch(() => json({ verified: true }));
    const [first, second] = await Promise.all([verifyHuman(), verifyHuman()]);
    assert.deepEqual([first, second], [true, true]);
    assert.deepEqual(resets, ['widget-1']);
    assert.deepEqual(executes, ['widget-1']);
    assert.equal(calls.length, 1);
    assert.equal(await verifyHuman(), true);
    assert.equal(calls.length, 1);
    assert.deepEqual(executes, ['widget-1']);
  });

  test('a verified session retries the search once after verification_required', async () => {
    let attempts = 0;
    const calls = stubFetch(() =>
      ++attempts === 1
        ? json({ message: 'verification_required' }, 403)
        : json(SEARCH_OK)
    );
    const result = await searchPositionDatabases(FEN_A);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], calls[1]);
    assert.match(String(calls[0]?.body['sessionId']), /^[0-9a-f-]{36}$/);
    assert.deepEqual(result, {
      lichess: { found: true, url: 'https://lichess.org/analysis/found' },
      chessdb: { found: false, url: 'https://www.chessdb.cn/found' }
    });
  });

  test('a 403 with a different message is not retried', async () => {
    const calls = stubFetch(() => json({ message: 'forbidden' }, 403));
    await assert.rejects(searchPositionDatabases(FEN_A), {
      message: 'forbidden'
    });
    assert.equal(calls.length, 1);
  });

  test('empty and invalid positions never reach the network and return link-only results', async () => {
    const calls = stubFetch(() => json(SEARCH_OK));
    assert.deepEqual(await searchPositionDatabases(''), {
      lichess: { found: false, url: 'https://lichess.org/analysis/standard/' },
      chessdb: { found: false, url: 'https://www.chessdb.cn/queryc_en/?' }
    });
    assert.deepEqual(await searchPositionDatabases('x y'), {
      lichess: {
        found: false,
        url: 'https://lichess.org/analysis/standard/x_y'
      },
      chessdb: { found: false, url: 'https://www.chessdb.cn/queryc_en/?x_y' }
    });
    assert.deepEqual(calls, []);
  });

  test('only https result links are trusted; others fall back to the computed link and not-found', async () => {
    stubFetch(() =>
      json({
        lichess: hit(true, 'javascript:alert(1)'),
        chessdb: hit(true, 'https://www.chessdb.cn/ok')
      })
    );
    assert.deepEqual(await searchPositionDatabases(FEN_A), {
      lichess: {
        found: false,
        url: 'https://lichess.org/analysis/standard/8/8/8/3k4/8/4K3/3Q4/8_w_-_-_0_1'
      },
      chessdb: { found: true, url: 'https://www.chessdb.cn/ok' }
    });
  });

  test('malformed responses are rejected', async (t) => {
    const log = captureConsole(t, 'error');
    const bad: [unknown, number, string][] = [
      [{ lichess: hit(true, 'https://x.test') }, 200, 'invalid_response'],
      [
        {
          lichess: { found: 'yes', url: 'https://x.test' },
          chessdb: hit(true, 'https://x.test')
        },
        200,
        'invalid_response'
      ],
      [
        {
          lichess: hit(true, 'https://x.test'),
          chessdb: { found: true, url: 5 }
        },
        200,
        'invalid_response'
      ],
      [{ lichess: null, chessdb: null }, 200, 'invalid_response'],
      [[], 200, 'invalid_response'],
      [{ message: 'upstream down' }, 502, 'upstream down'],
      [{}, 404, 'request_failed']
    ];
    for (const [body, status, message] of bad) {
      stubFetch(() => json(body, status));
      await assert.rejects(
        searchPositionDatabases(FEN_A),
        { message },
        JSON.stringify(body)
      );
      mock.restoreAll();
    }
    assert.equal(log().length, 1);
  });

  test('an already aborted signal stops before any request', async () => {
    const calls = stubFetch(() => json(SEARCH_OK));
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(searchPositionDatabases(FEN_A, controller.signal), {
      name: 'AbortError'
    });
    assert.deepEqual(calls, []);
  });

  test('aborting while the request is in flight discards the response', async () => {
    const gate = deferred<Response>();
    stubFetch(() => gate.promise);
    const controller = new AbortController();
    const search = searchPositionDatabases(FEN_A, controller.signal);
    controller.abort();
    gate.resolve(json(SEARCH_OK));
    await assert.rejects(search, { name: 'AbortError' });
  });
});

describe('database search hook', () => {
  const FEN_NEXT = '7k/5K2/8/8/8/8/6Q1/8 w - - 0 1';
  const ok = (lichessFound: boolean, chessdbFound: boolean, tag: string) =>
    json({
      lichess: hit(lichessFound, `https://lichess.org/${tag}`),
      chessdb: hit(chessdbFound, `https://www.chessdb.cn/${tag}`)
    });
  const snapshot = (h: { current: ReturnType<typeof useDatabaseSearch> }) => ({
    lichess: [h.current.lichess.status, h.current.lichess.url],
    chessdb: [h.current.chessdb.status, h.current.chessdb.url]
  });

  test('providers start idle with their labels', () => {
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    assert.deepEqual(
      [h.current.lichess.label, h.current.chessdb.label],
      ['Lichess', 'ChessDB']
    );
    h.unmount();
  });

  test('searchAll marks both providers searching and then applies found and not-found', async () => {
    const gate = deferred<Response>();
    const calls = stubFetch(() => gate.promise);
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['searching', null],
      chessdb: ['searching', null]
    });
    await actAsync(async () => {
      gate.resolve(ok(true, false, 'a'));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['found', 'https://lichess.org/a'],
      chessdb: ['notfound', 'https://www.chessdb.cn/a']
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.body['fen'], FEN_A);
    h.unmount();
  });

  test('searching one provider leaves the other untouched', async () => {
    stubFetch(() => ok(true, true, 'one'));
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    await actAsync(async () => {
      h.current.chessdb.search();
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['found', 'https://www.chessdb.cn/one']
    });
    h.unmount();
  });

  test('a failed request marks the searched providers as error', async (t) => {
    captureConsole(t, 'error');
    stubFetch(() => json({ message: 'down' }, 500));
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    await actAsync(async () => {
      h.current.searchAll();
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['error', null],
      chessdb: ['error', null]
    });
    h.unmount();
  });

  test('blank, invalid and fairy positions never search', async () => {
    const calls = stubFetch(() => ok(true, true, 'x'));
    for (const fen of [
      '',
      '   ',
      'not a fen',
      'hello',
      '8/8/8/3k4/8/4K3/3C4/8 w - - 0 1'
    ]) {
      const h = renderHook((value: string) => useDatabaseSearch(value), fen);
      await actAsync(async () => {
        h.current.searchAll();
        h.current.lichess.search();
        await nextTask();
      });
      assert.deepEqual(
        snapshot(h),
        {
          lichess: ['idle', null],
          chessdb: ['idle', null]
        },
        fen
      );
      h.unmount();
    }
    assert.deepEqual(calls, []);
  });

  test('changing the position resets results and ignores a late answer for the old one', async () => {
    const gates = new Map<string, ReturnType<typeof deferred<Response>>>();
    stubFetch(({ body }) => {
      const gate = deferred<Response>();
      gates.set(String(body['fen']), gate);
      return gate.promise;
    });
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    h.rerender(FEN_NEXT);
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    await actAsync(async () => {
      gates.get(FEN_A)?.resolve(ok(true, true, 'stale'));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    h.unmount();
  });

  test('out-of-order answers: the new position keeps its own result when the old one lands last', async () => {
    const gates = new Map<string, ReturnType<typeof deferred<Response>>>();
    stubFetch(({ body }) => {
      const gate = deferred<Response>();
      gates.set(String(body['fen']), gate);
      return gate.promise;
    });
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    h.rerender(FEN_NEXT);
    actSync(() => {
      h.current.searchAll();
    });
    await actAsync(async () => {
      gates.get(FEN_NEXT)?.resolve(ok(false, true, 'new'));
      await nextTask();
    });
    await actAsync(async () => {
      gates.get(FEN_A)?.resolve(ok(true, false, 'old'));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['notfound', 'https://lichess.org/new'],
      chessdb: ['found', 'https://www.chessdb.cn/new']
    });
    h.unmount();
  });

  test('an old failure does not overwrite the state of the new position', async (t) => {
    captureConsole(t, 'error');
    const gates = new Map<string, ReturnType<typeof deferred<Response>>>();
    stubFetch(({ body }) => {
      const gate = deferred<Response>();
      gates.set(String(body['fen']), gate);
      return gate.promise;
    });
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    actSync(() => {
      h.current.searchAll();
    });
    h.rerender(FEN_NEXT);
    await actAsync(async () => {
      gates.get(FEN_A)?.resolve(json({ message: 'down' }, 500));
      await nextTask();
    });
    assert.deepEqual(snapshot(h), {
      lichess: ['idle', null],
      chessdb: ['idle', null]
    });
    h.unmount();
  });

  test('the provider objects stay stable while nothing changes', () => {
    const h = renderHook((fen: string) => useDatabaseSearch(fen), FEN_A);
    const before = h.current;
    h.rerender(FEN_A);
    assert.equal(h.current, before);
    h.unmount();
  });
});

const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
const textOf = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const exportFile = (
  name: string,
  extension: string,
  content: string,
  type = ''
): ExportFile => ({
  name,
  extension,
  blob: new Blob([content], { type })
});

function directoryHandle(log: string[], failOn?: string) {
  const written = new Map<string, string>();
  const root = {
    getDirectoryHandle: async (name: string, options: object) => {
      log.push(`dir:${name}:${JSON.stringify(options)}`);
      return {
        getFileHandle: async (file: string, fileOptions: object) => {
          log.push(`file:${file}:${JSON.stringify(fileOptions)}`);
          return {
            createWritable: async () => ({
              write: async (blob: Blob) => {
                if (file === failOn) throw new Error('disk full');
                written.set(file, await blob.text());
              },
              close: async () => {
                log.push(`close:${file}`);
              }
            })
          };
        }
      };
    }
  };
  return { root: root as unknown as FileSystemDirectoryHandle, written };
}

describe('saving to a folder', () => {
  test('there is no folder picker without browser support', async () => {
    stubGlobal('window', new EventTarget());
    assert.equal(await chooseFolderLocation(), undefined);
  });

  test('the picker is asked for a read-write export directory with a stable id', async () => {
    const requests: unknown[] = [];
    const handle = {};
    stubGlobal('window', {
      showDirectoryPicker: async (options: unknown) => {
        requests.push(options);
        return handle;
      }
    });
    assert.equal(await chooseFolderLocation(), handle);
    assert.deepEqual(requests, [
      { id: 'chessviewer-export', mode: 'readwrite' }
    ]);
  });

  test('dismissing the picker becomes a cancelled export that keeps the cause', async () => {
    const abort = new DOMException('dismissed', 'AbortError');
    stubGlobal('window', {
      showDirectoryPicker: async () => {
        throw abort;
      }
    });
    await assert.rejects(chooseFolderLocation(), (error: Error) => {
      assert.equal(error.message, 'Export cancelled');
      assert.equal(error.cause, abort);
      return true;
    });
  });

  test('other picker failures are rethrown unchanged', async () => {
    const denied = new DOMException('blocked', 'SecurityError');
    const plain = new Error('boom');
    for (const failure of [denied, plain]) {
      stubGlobal('window', {
        showDirectoryPicker: async () => {
          throw failure;
        }
      });
      await assert.rejects(
        chooseFolderLocation(),
        (error) => error === failure
      );
    }
  });

  test('files are written in order into a created sub folder and each is closed', async () => {
    const log: string[] = [];
    const { root, written } = directoryHandle(log);
    await writeFolder(root, 'set', [
      exportFile('a', 'png', 'AAA'),
      exportFile('b', 'svg', 'BBB')
    ]);
    assert.deepEqual(log, [
      'dir:set:{"create":true}',
      'file:a.png:{"create":true}',
      'close:a.png',
      'file:b.svg:{"create":true}',
      'close:b.svg'
    ]);
    assert.deepEqual(
      [...written],
      [
        ['a.png', 'AAA'],
        ['b.svg', 'BBB']
      ]
    );
  });

  test('a failing write stops the export before the next file', async () => {
    const log: string[] = [];
    const { root, written } = directoryHandle(log, 'b.svg');
    await assert.rejects(
      writeFolder(root, 'set', [
        exportFile('a', 'png', 'AAA'),
        exportFile('b', 'svg', 'BBB'),
        exportFile('c', 'png', 'CCC')
      ]),
      { message: 'disk full' }
    );
    assert.deepEqual([...written.keys()], ['a.png']);
    assert.deepEqual(log, [
      'dir:set:{"create":true}',
      'file:a.png:{"create":true}',
      'close:a.png',
      'file:b.svg:{"create":true}'
    ]);
  });
});

describe('zip archives', () => {
  test('entries round-trip with their paths and exact bytes', async () => {
    const archive = await zipFiles([
      { path: 'one/a.png', blob: new Blob(['hello'], { type: 'image/png' }) },
      { path: 'b.svg', blob: new Blob(['<svg/>'], { type: 'image/svg+xml' }) }
    ]);
    assert.equal(archive.type, 'application/zip');
    const entries = unzipSync(await bytesOf(archive));
    assert.deepEqual(Object.keys(entries).sort(), ['b.svg', 'one/a.png']);
    assert.equal(textOf(entries['one/a.png'] as Uint8Array), 'hello');
    assert.equal(textOf(entries['b.svg'] as Uint8Array), '<svg/>');
  });

  test('raster images are stored uncompressed while SVG text is deflated', async () => {
    const method = async (type: string) => {
      const archive = await zipFiles([
        { path: 'f', blob: new Blob(['a'.repeat(500)], { type }) }
      ]);
      const header = await bytesOf(archive);
      return (header[8] ?? 0) | ((header[9] ?? 0) << 8);
    };
    assert.deepEqual(
      [
        await method('image/png'),
        await method('image/jpeg'),
        await method(''),
        await method('image/svg+xml')
      ],
      [0, 0, 0, 8]
    );
  });

  test('an empty list produces a valid empty archive', async () => {
    const archive = await zipFiles([]);
    assert.deepEqual(unzipSync(await bytesOf(archive)), {});
  });
});

describe('export delivery', () => {
  const files = [
    exportFile('a', 'png', 'AAA', 'image/png'),
    exportFile('b', 'svg', '<svg/>', 'image/svg+xml')
  ];
  const names = (saved: { name: string }[]) => saved.map(({ name }) => name);

  test('nothing is delivered for an empty list', async () => {
    const { saved } = downloads();
    const log: string[] = [];
    const { root } = directoryHandle(log);
    await deliverExportFiles([], { zip: true }, 'set', root);
    assert.deepEqual(saved, []);
    assert.deepEqual(log, []);
  });

  test('plain delivery downloads each file under its own name', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: false }, undefined, undefined);
    assert.deepEqual(names(saved), ['a.png', 'b.svg']);
    assert.deepEqual(await Promise.all(saved.map(({ blob }) => blob.text())), [
      'AAA',
      '<svg/>'
    ]);
  });

  test('a chosen location with a folder name writes directly and downloads nothing', async () => {
    const { saved } = downloads();
    const { root, written } = directoryHandle([]);
    await deliverExportFiles(files, { zip: true }, 'set', root);
    assert.deepEqual(saved, []);
    assert.deepEqual(
      [...written],
      [
        ['a.png', 'AAA'],
        ['b.svg', '<svg/>']
      ]
    );
  });

  test('a location without a folder name falls back to the packaging choice', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    const log: string[] = [];
    const { root } = directoryHandle(log);
    await deliverExportFiles(files, { zip: false }, undefined, root);
    assert.deepEqual(log, []);
    assert.deepEqual(names(saved), ['a.png', 'b.svg']);
  });

  test('zip packaging without a folder stores flat paths in the default archive', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: true }, undefined, undefined);
    assert.deepEqual(names(saved), ['chessboard-export.zip']);
    const entries = unzipSync(await bytesOf((saved[0] as { blob: Blob }).blob));
    assert.deepEqual(Object.keys(entries).sort(), ['a.png', 'b.svg']);
  });

  test('a folder name without a location zips the files inside that folder', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { saved } = downloads();
    await deliverExportFiles(files, { zip: false }, 'my-set', undefined);
    assert.deepEqual(names(saved), ['my-set.zip']);
    const entries = unzipSync(await bytesOf((saved[0] as { blob: Blob }).blob));
    assert.deepEqual(Object.keys(entries).sort(), [
      'my-set/a.png',
      'my-set/b.svg'
    ]);
    assert.equal(textOf(entries['my-set/a.png'] as Uint8Array), 'AAA');
  });
});

describe('security events', () => {
  function stubQuery(result: () => Promise<unknown>) {
    const calls: unknown[][] = [];
    const query = {
      select: (...args: unknown[]) => {
        calls.push(['select', ...args]);
        return query;
      },
      order: (...args: unknown[]) => {
        calls.push(['order', ...args]);
        return query;
      },
      returns: () => {
        calls.push(['returns']);
        return query;
      },
      limit: (...args: unknown[]) => {
        calls.push(['limit', ...args]);
        return result();
      }
    };
    stubProperty(supabase, 'from', (table: string) => {
      calls.push(['from', table]);
      return query;
    });
    return calls;
  }

  test('rows are mapped to camel case and the query is newest first with the default limit', async () => {
    const calls = stubQuery(async () => ({
      data: [
        { id: 'e1', event_type: 'login', created_at: '2024-01-02T00:00:00Z' },
        {
          id: 'e2',
          event_type: 'mfa_enabled',
          created_at: '2024-01-01T00:00:00Z'
        }
      ],
      error: null
    }));
    assert.deepEqual(await securityEventsService.recent(), [
      { id: 'e1', eventType: 'login', createdAt: '2024-01-02T00:00:00Z' },
      { id: 'e2', eventType: 'mfa_enabled', createdAt: '2024-01-01T00:00:00Z' }
    ]);
    assert.deepEqual(calls, [
      ['from', 'security_events'],
      ['select', 'id, event_type, created_at'],
      ['order', 'created_at', { ascending: false }],
      ['returns'],
      ['limit', 5]
    ]);
  });

  test('an explicit limit is passed through', async () => {
    const calls = stubQuery(async () => ({ data: [], error: null }));
    assert.deepEqual(await securityEventsService.recent(0), []);
    assert.deepEqual(calls.at(-1), ['limit', 0]);
  });

  test('a missing table or empty data quietly yields no events', async () => {
    stubQuery(async () => ({ data: null, error: { code: '42P01' } }));
    assert.deepEqual(await securityEventsService.recent(), []);
    stubQuery(async () => ({ data: null, error: null }));
    assert.deepEqual(await securityEventsService.recent(), []);
  });

  test('other errors and thrown failures are logged and yield no events', async (t) => {
    const log = captureConsole(t, 'error');
    stubQuery(async () => ({
      data: null,
      error: { code: '500', message: 'bad' }
    }));
    assert.deepEqual(await securityEventsService.recent(), []);
    stubQuery(async () => {
      throw new Error('network');
    });
    assert.deepEqual(await securityEventsService.recent(), []);
    assert.equal(log().length, 2);
  });
});

describe('mfa error mapping', () => {
  const GENERIC =
    'Two-factor authentication (2FA) operation failed. Please try again.';

  test('messages come from errors and error-like objects', () => {
    assert.equal(getMfaErrorMessage(new Error('bad code')), 'bad code');
    assert.equal(getMfaErrorMessage({ message: 'from api' }), 'from api');
  });

  test('anything without a usable message maps to the generic text', () => {
    for (const value of [
      new Error(''),
      { message: '' },
      {},
      null,
      undefined,
      'text',
      42
    ])
      assert.equal(getMfaErrorMessage(value), GENERIC, String(value));
  });

  test('only status 422 marks MFA as disabled for the project', () => {
    assert.equal(isProjectMfaDisabledError({ status: 422 }), true);
    for (const value of [
      { status: 400 },
      { status: '422' },
      {},
      null,
      undefined,
      422,
      'status'
    ])
      assert.equal(isProjectMfaDisabledError(value), false, String(value));
  });
});

interface FakeFactor {
  id: string;
  status: string;
  factor_type: string;
  friendly_name?: string;
  created_at?: string;
}

const GENERIC_MFA_ERROR =
  'Two-factor authentication (2FA) operation failed. Please try again.';

function mfaBackend(
  options: {
    factors?: FakeFactor[];
    session?: boolean;
    listError?: unknown;
    rpc?: () => Promise<{ data: string[] | null }>;
  } = {}
) {
  const state = { factors: options.factors ?? [] };
  const calls: unknown[][] = [];
  const reply = <T>(name: string, value: T, ...args: unknown[]) => {
    calls.push([name, ...args]);
    return Promise.resolve(value);
  };
  stubProperty(supabase.auth, 'getSession', () =>
    Promise.resolve({
      data: { session: options.session === false ? null : { user: {} } }
    })
  );
  stubProperty(supabase.auth, 'getUser', () =>
    Promise.resolve({ data: { user: { email: 'a@b.c' } } })
  );
  stubProperty(supabase.auth.mfa, 'listFactors', () => {
    calls.push(['list']);
    return Promise.resolve(
      options.listError === undefined
        ? {
            data: {
              all: state.factors,
              totp: state.factors.filter(
                (factor) =>
                  factor.factor_type === 'totp' && factor.status === 'verified'
              )
            },
            error: null
          }
        : { data: null, error: options.listError }
    );
  });
  stubProperty(
    supabase.auth.mfa,
    'unenroll',
    ({ factorId }: { factorId: string }) => {
      state.factors = state.factors.filter(({ id }) => id !== factorId);
      return reply('unenroll', { error: null }, factorId);
    }
  );
  stubProperty(
    supabase.auth.mfa,
    'enroll',
    (params: Record<string, unknown>) => {
      state.factors = [
        ...state.factors,
        { id: 'new', status: 'unverified', factor_type: 'totp' }
      ];
      return reply(
        'enroll',
        {
          data: { type: 'totp', totp: { qr_code: 'qr', secret: 'S' } },
          error: null
        },
        params
      );
    }
  );
  stubProperty(
    supabase.auth.mfa,
    'challenge',
    ({ factorId }: { factorId: string }) =>
      reply(
        'challenge',
        { data: { id: `challenge-${factorId}` }, error: null },
        factorId
      )
  );
  stubProperty(
    supabase.auth.mfa,
    'verify',
    (params: { factorId: string; challengeId: string; code: string }) => {
      calls.push(['verify', params]);
      if (params.code !== '123456')
        return Promise.resolve({ error: { message: 'Invalid TOTP code' } });
      state.factors = state.factors.map((factor) =>
        factor.id === params.factorId
          ? { ...factor, status: 'verified' }
          : factor
      );
      return Promise.resolve({ error: null });
    }
  );
  stubProperty(
    supabase,
    'rpc',
    options.rpc ??
      (() =>
        reply('rpc', { data: ['code-1', 'code-2'] }, 'generate_recovery_codes'))
  );
  return { state, calls };
}

describe('mfa api', () => {
  test('enrolment names the factor after the email with a random suffix and returns the totp data', async () => {
    const { calls } = mfaBackend();
    mock.method(Math, 'random', () => 0.5);
    assert.deepEqual(await mfaApi.enroll('a@b.c'), {
      qr_code: 'qr',
      secret: 'S'
    });
    assert.deepEqual(await mfaApi.enroll(undefined), {
      qr_code: 'qr',
      secret: 'S'
    });
    assert.deepEqual(calls, [
      [
        'enroll',
        { factorType: 'totp', issuer: 'ChessViewer', friendlyName: 'a@b.c (i)' }
      ],
      [
        'enroll',
        {
          factorType: 'totp',
          issuer: 'ChessViewer',
          friendlyName: 'ChessViewer Auth (i)'
        }
      ]
    ]);
  });

  test('enrolment errors map to precise messages', async () => {
    mfaBackend();
    const cases: [unknown, string][] = [
      [{ message: 'rate limited', status: 429 }, 'rate limited'],
      [
        { message: 'MFA disabled', status: 422 },
        '2FA setup failed (MFA disabled). Please ensure MFA/TOTP is enabled in your Supabase project settings.'
      ],
      [{ message: 'Email not confirmed', status: 422 }, 'Email not confirmed'],
      [
        { status: 422 },
        `2FA setup failed (${GENERIC_MFA_ERROR}). Please ensure MFA/TOTP is enabled in your Supabase project settings.`
      ],
      [{}, GENERIC_MFA_ERROR]
    ];
    for (const [error, message] of cases) {
      stubProperty(supabase.auth.mfa, 'enroll', () =>
        Promise.resolve({ data: null, error })
      );
      await assert.rejects(mfaApi.enroll('a@b.c'), { message });
    }
  });

  test('enrolment rejects a missing response and non-totp factors', async () => {
    mfaBackend();
    stubProperty(supabase.auth.mfa, 'enroll', () =>
      Promise.resolve({ data: null, error: null })
    );
    await assert.rejects(mfaApi.enroll('a@b.c'), {
      message: 'Failed to start setup.'
    });
    stubProperty(supabase.auth.mfa, 'enroll', () =>
      Promise.resolve({ data: { type: 'phone' }, error: null })
    );
    await assert.rejects(mfaApi.enroll('a@b.c'), {
      message: 'Only TOTP is supported.'
    });
  });

  test('challenge, verify and unenroll surface mapped errors and reject empty challenges', async () => {
    mfaBackend();
    stubProperty(supabase.auth.mfa, 'challenge', () =>
      Promise.resolve({ data: null, error: { message: 'no challenge' } })
    );
    await assert.rejects(mfaApi.challenge('f'), { message: 'no challenge' });
    stubProperty(supabase.auth.mfa, 'challenge', () =>
      Promise.resolve({ data: null, error: null })
    );
    await assert.rejects(mfaApi.challenge('f'), {
      message: 'Failed to create challenge.'
    });
    stubProperty(supabase.auth.mfa, 'verify', () =>
      Promise.resolve({ error: { message: 'wrong code' } })
    );
    await assert.rejects(mfaApi.verify('f', 'c', '1'), {
      message: 'wrong code'
    });
    stubProperty(supabase.auth.mfa, 'unenroll', () =>
      Promise.resolve({ error: {} })
    );
    await assert.rejects(mfaApi.unenroll('f'), { message: GENERIC_MFA_ERROR });
  });

  test('recovery codes default to an empty list', async () => {
    mfaBackend({ rpc: () => Promise.resolve({ data: null }) });
    assert.deepEqual(await mfaApi.generateRecoveryCodes(), []);
    mfaBackend();
    assert.deepEqual(await mfaApi.generateRecoveryCodes(), [
      'code-1',
      'code-2'
    ]);
  });

  test('only a totp factor with the requested status is found', () => {
    const all = [
      { id: 'p', status: 'unverified', factor_type: 'phone' },
      { id: 'v', status: 'verified', factor_type: 'totp' },
      { id: 'u1', status: 'unverified', factor_type: 'totp' },
      { id: 'u2', status: 'unverified', factor_type: 'totp' }
    ];
    assert.equal(mfaApi.findFactorByStatus({ all }, 'unverified')?.id, 'u1');
    assert.equal(mfaApi.findFactorByStatus({ all }, 'verified')?.id, 'v');
    assert.equal(mfaApi.findFactorByStatus({ all }, 'missing'), null);
    assert.equal(mfaApi.findFactorByStatus({}, 'verified'), null);
    assert.equal(mfaApi.findFactorByStatus(null, 'verified'), null);
  });
});

describe('mfa state machine', () => {
  const verified: FakeFactor = {
    id: 'v1',
    status: 'verified',
    factor_type: 'totp',
    friendly_name: 'Phone',
    created_at: '2024-01-01'
  };
  const unverified: FakeFactor = {
    id: 'u1',
    status: 'unverified',
    factor_type: 'totp'
  };

  async function mounted(options: Parameters<typeof mfaBackend>[0] = {}) {
    const backend = mfaBackend(options);
    const h = renderHook(() => useMfa());
    assert.equal(h.current.status, 'loading');
    await settle();
    return { h, ...backend };
  }

  test('a signed-out visitor is disabled with no factors', async () => {
    const { h, calls } = await mounted({ session: false });
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(h.current.verifiedFactors, []);
    assert.deepEqual(calls, []);
    h.unmount();
  });

  test('verified factors enable MFA and are mapped with null fallbacks', async () => {
    const { h } = await mounted({
      factors: [
        verified,
        { id: 'v2', status: 'verified', factor_type: 'totp' },
        unverified
      ]
    });
    assert.equal(h.current.status, 'enabled');
    assert.deepEqual(h.current.verifiedFactors, [
      { id: 'v1', friendlyName: 'Phone', createdAt: '2024-01-01' },
      { id: 'v2', friendlyName: null, createdAt: null }
    ]);
    h.unmount();
  });

  test('only unverified factors leave MFA disabled', async () => {
    const { h } = await mounted({ factors: [unverified] });
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(h.current.verifiedFactors, []);
    assert.equal(h.current.isMfaUnavailable, false);
    h.unmount();
  });

  test('a 422 from the project marks MFA unavailable, other errors do not', async () => {
    const unavailable = await mounted({ listError: { status: 422 } });
    assert.equal(unavailable.h.current.status, 'disabled');
    assert.equal(unavailable.h.current.isMfaUnavailable, true);
    unavailable.h.unmount();
    const failing = await mounted({ listError: { status: 500 } });
    assert.equal(failing.h.current.status, 'disabled');
    assert.equal(failing.h.current.isMfaUnavailable, false);
    failing.h.unmount();
  });

  test('a thrown lookup is logged and leaves MFA disabled', async (t) => {
    const log = captureConsole(t, 'error');
    mfaBackend();
    stubProperty(supabase.auth, 'getSession', () =>
      Promise.reject(new Error('offline'))
    );
    const h = renderHook(() => useMfa());
    await settle();
    assert.equal(h.current.status, 'disabled');
    assert.equal(log().length, 1);
    h.unmount();
  });

  test('enrolment needs a signed-in user', async () => {
    const { h } = await mounted();
    stubProperty(supabase.auth, 'getUser', () =>
      Promise.resolve({ data: { user: null } })
    );
    await assert.rejects(h.current.startEnrollment(), {
      message: 'Please sign in.'
    });
    h.unmount();
  });

  test('enrolment discards stale unverified totp factors and keeps verified ones', async () => {
    const { h, calls, state } = await mounted({
      factors: [
        verified,
        unverified,
        { id: 'u2', status: 'unverified', factor_type: 'totp' },
        { id: 'ph', status: 'unverified', factor_type: 'phone' }
      ]
    });
    mock.method(Math, 'random', () => 0.5);
    calls.length = 0;
    const totp = await h.current.startEnrollment();
    assert.deepEqual(totp, { qr_code: 'qr', secret: 'S' });
    assert.deepEqual(
      calls.filter(([name]) => name === 'unenroll'),
      [
        ['unenroll', 'u1'],
        ['unenroll', 'u2']
      ]
    );
    assert.deepEqual(
      state.factors.map(({ id }) => id),
      ['v1', 'ph', 'new']
    );
    h.unmount();
  });

  test('malformed codes are rejected before any request', async () => {
    const { h, calls } = await mounted({ factors: [unverified] });
    calls.length = 0;
    for (const code of [
      '',
      '12345',
      '1234567',
      '12345a',
      ' 123456',
      '123456 ',
      '123\n456',
      '١٢٣٤٥٦'
    ])
      await assert.rejects(
        h.current.verifyAndEnable(code),
        { message: 'Code must be 6 digits.' },
        JSON.stringify(code)
      );
    assert.deepEqual(calls, []);
    h.unmount();
  });

  test('verifying without a pending setup says to start over', async () => {
    const { h } = await mounted({ factors: [verified] });
    await assert.rejects(h.current.verifyAndEnable('123456'), {
      message: 'No active 2FA setup found. Please start over.'
    });
    h.unmount();
  });

  test('a wrong code keeps MFA off and a retry with the right code enables it with recovery codes', async () => {
    const { h, calls } = await mounted({ factors: [unverified] });
    calls.length = 0;
    await assert.rejects(h.current.verifyAndEnable('000000'), {
      message: 'Invalid TOTP code'
    });
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(
      calls.filter(([name]) => name === 'rpc'),
      []
    );
    let codes: string[] = [];
    await actAsync(async () => {
      codes = await h.current.verifyAndEnable('123456');
    });
    assert.deepEqual(codes, ['code-1', 'code-2']);
    assert.equal(h.current.status, 'enabled');
    assert.deepEqual(
      h.current.verifiedFactors.map(({ id }) => id),
      ['u1']
    );
    assert.deepEqual(
      calls.filter(([name]) => name === 'challenge' || name === 'verify'),
      [
        ['challenge', 'u1'],
        [
          'verify',
          { factorId: 'u1', challengeId: 'challenge-u1', code: '000000' }
        ],
        ['challenge', 'u1'],
        [
          'verify',
          { factorId: 'u1', challengeId: 'challenge-u1', code: '123456' }
        ]
      ]
    );
    h.unmount();
  });

  test('a recovery code failure is logged but MFA is still enabled', async (t) => {
    const log = captureConsole(t, 'error');
    const { h } = await mounted({
      factors: [unverified],
      rpc: () => Promise.reject(new Error('rpc down'))
    });
    let codes: string[] = ['sentinel'];
    await actAsync(async () => {
      codes = await h.current.verifyAndEnable('123456');
    });
    assert.deepEqual(codes, []);
    assert.equal(h.current.status, 'enabled');
    assert.equal(log().length, 1);
    h.unmount();
  });

  test('disabling removes every verified factor and refreshes to disabled', async () => {
    const { h, calls } = await mounted({
      factors: [verified, { id: 'v2', status: 'verified', factor_type: 'totp' }]
    });
    calls.length = 0;
    await actAsync(h.current.disableMfa);
    assert.deepEqual(
      calls.filter(([name]) => name === 'unenroll'),
      [
        ['unenroll', 'v1'],
        ['unenroll', 'v2']
      ]
    );
    assert.equal(h.current.status, 'disabled');
    assert.deepEqual(h.current.verifiedFactors, []);
    h.unmount();
  });

  test('disabling before the factors are known looks them up first', async () => {
    const { h, calls, state } = await mounted({ factors: [] });
    state.factors = [verified];
    calls.length = 0;
    await actAsync(h.current.disableMfa);
    assert.deepEqual(
      calls.filter(([name]) => name === 'unenroll'),
      [['unenroll', 'v1']]
    );
    assert.equal(h.current.status, 'disabled');
    h.unmount();
  });

  test('a failed unenroll rejects and leaves the enabled state untouched', async () => {
    const { h } = await mounted({ factors: [verified] });
    stubProperty(supabase.auth.mfa, 'unenroll', () =>
      Promise.resolve({ error: { message: 'cannot remove' } })
    );
    await actAsync(async () => {
      await assert.rejects(h.current.disableMfa(), {
        message: 'cannot remove'
      });
    });
    assert.equal(h.current.status, 'enabled');
    assert.equal(h.current.verifiedFactors.length, 1);
    h.unmount();
  });
});

const KEYWORDS: PopeyeKeyword[] = [
  { name: 'Madrasi' },
  { name: 'Circe', syntax: 'Optional: Circe variant' },
  { name: 'Anticirce', syntax: 'Circe family' },
  { name: 'Defence', syntax: 'Defence <moves>' },
  { name: 'MaxSolutions', syntax: 'MaxSolutions <n>' }
];

describe('keyword search', () => {
  test('keywords need parameters only when a non-optional syntax is declared', () => {
    assert.equal(needsParameters(undefined), false);
    assert.equal(needsParameters({ name: 'Circe' }), false);
    assert.equal(needsParameters({ name: 'Circe', syntax: '' }), false);
    assert.equal(
      needsParameters({ name: 'Circe', syntax: 'Optional: variant' }),
      false
    );
    assert.equal(
      needsParameters({ name: 'Defence', syntax: 'Defence <n>' }),
      true
    );
    assert.equal(
      needsParameters({ name: 'X', syntax: 'optional lowercase' }),
      true
    );
  });

  test('an empty term returns a copy of the sorted list', () => {
    const sorted = [...KEYWORDS];
    const ranked = rankKeywords(sorted, '');
    assert.deepEqual(ranked, sorted);
    assert.notEqual(ranked, sorted);
  });

  test('prefix matches come first, then name-or-syntax matches, each in the given order', () => {
    const sorted = [...KEYWORDS].sort((a, b) => a.name.localeCompare(b.name));
    assert.deepEqual(
      rankKeywords(sorted, 'circe').map(({ name }) => name),
      ['Circe', 'Anticirce']
    );
    assert.deepEqual(
      rankKeywords(sorted, 'ma').map(({ name }) => name),
      ['Madrasi', 'MaxSolutions']
    );
    assert.deepEqual(
      rankKeywords(sorted, 'family').map(({ name }) => name),
      ['Anticirce']
    );
    assert.deepEqual(
      rankKeywords(sorted, 'moves').map(({ name }) => name),
      ['Defence']
    );
    assert.deepEqual(rankKeywords(sorted, 'zzz'), []);
  });

  test('duplicate texts get numbered keys in order', () => {
    assert.deepEqual(
      uniqueKeys([
        { text: 'Circe' },
        { text: 'Madrasi' },
        { text: 'Circe' },
        { text: 'Circe' }
      ]),
      ['Circe#1', 'Madrasi#1', 'Circe#2', 'Circe#3']
    );
    assert.deepEqual(uniqueKeys([]), []);
  });
});

describe('keyword editor', () => {
  interface EditorProps {
    value: string;
    grammar: KeywordGrammar;
  }

  function setup(value = '', grammar: KeywordGrammar = CONDITION_GRAMMAR) {
    const changes: string[] = [];
    const refCalls: unknown[] = [];
    const h = renderHook(
      (props: EditorProps) =>
        useKeywordEditor({
          keywords: KEYWORDS,
          grammar: props.grammar,
          value: props.value,
          onChange: (next) => changes.push(next),
          inputRef: (element) => {
            refCalls.push(element);
          }
        }),
      { value, grammar }
    );
    return { h, changes, refCalls };
  }

  const press = (key: string) => {
    const prevented: boolean[] = [];
    const event = {
      key,
      preventDefault: () => prevented.push(true)
    } as never;
    return { event, prevented };
  };

  test('items and unique keys follow the value, including duplicates and unknown text', () => {
    const { h } = setup('Circe\nMadrasi\nCirce\nZZZ top');
    assert.deepEqual(h.current.items, [
      { keyword: 'Circe', text: 'Circe' },
      { keyword: 'Madrasi', text: 'Madrasi' },
      { keyword: 'Circe', text: 'Circe' },
      { keyword: null, text: 'ZZZ top' }
    ]);
    assert.deepEqual(h.current.keys, [
      'Circe#1',
      'Madrasi#1',
      'Circe#2',
      'ZZZ top#1'
    ]);
    h.unmount();
  });

  test('adding an abbreviation appends the full keyword on a new line', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.setQuery('mad'));
    actSync(() => h.current.setOpen(true));
    actSync(() => h.current.add('mad'));
    assert.deepEqual(changes, ['Circe\nMadrasi']);
    assert.equal(h.current.query, '');
    assert.equal(h.current.open, false);
    assert.equal(h.current.notice, '');
    assert.equal(h.current.editing, null);
    h.unmount();
  });

  test('the same keyword can be added twice', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.add('Circe'));
    assert.deepEqual(changes, ['Circe\nCirce']);
    h.unmount();
  });

  test('unknown and ambiguous keywords are refused with a notice and no change', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.add('  Bogus  '));
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “Bogus”, or the abbreviation is ambiguous.'
    );
    actSync(() => h.current.add('circ'));
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “circ”, or the abbreviation is ambiguous.'
    );
    actSync(() => h.current.add(''));
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “”, or the abbreviation is ambiguous.'
    );
    assert.deepEqual(changes, []);
    h.unmount();
  });

  test('a successful add clears an earlier notice', () => {
    const { h } = setup();
    actSync(() => h.current.add('Bogus'));
    actSync(() => h.current.add('Circe'));
    assert.equal(h.current.notice, '');
    h.unmount();
  });

  test('a keyword that takes parameters opens its inline editor after being added', () => {
    const { h, changes } = setup('Madrasi', OPTION_GRAMMAR);
    actSync(() => h.current.add('Defence'));
    assert.deepEqual(changes, ['Madrasi\nDefence']);
    assert.deepEqual(h.current.editing, { index: 1, text: 'Defence ' });
    h.unmount();
  });

  test('typed parameters are kept verbatim and need no inline editor', () => {
    const { h, changes } = setup('', OPTION_GRAMMAR);
    actSync(() => h.current.add('  Defence 2  '));
    assert.deepEqual(changes, ['Defence 2']);
    assert.equal(h.current.editing, null);
    h.unmount();
  });

  test('committing the inline editor normalises whitespace and replaces only that item', () => {
    const { h, changes } = setup('Madrasi\nDefence', OPTION_GRAMMAR);
    actSync(() => h.current.setEditing({ index: 1, text: '  Defence   3 ' }));
    actSync(() => h.current.commit());
    assert.deepEqual(changes, ['Madrasi\nDefence 3']);
    assert.equal(h.current.editing, null);
    h.unmount();
  });

  test('committing an empty edit removes the item', () => {
    const { h, changes } = setup('Madrasi\nDefence\nCirce', OPTION_GRAMMAR);
    actSync(() => h.current.setEditing({ index: 1, text: '   ' }));
    actSync(() => h.current.commit());
    assert.deepEqual(changes, ['Madrasi\nCirce']);
    h.unmount();
  });

  test('committing without an edit does nothing', () => {
    const { h, changes } = setup('Circe');
    actSync(() => h.current.commit());
    assert.deepEqual(changes, []);
    h.unmount();
  });

  test('options rank prefix matches first and flag the keywords already added', () => {
    const { h } = setup('Circe');
    actSync(() => h.current.setQuery('  ANTI circe'));
    assert.equal(h.current.term, 'anti');
    assert.deepEqual(h.current.options, [
      {
        value: 'Anticirce',
        label: 'Anticirce',
        detail: 'Circe family',
        selected: false
      }
    ]);
    actSync(() => h.current.setQuery(''));
    assert.deepEqual(
      h.current.options.map(({ value, selected }) => [value, selected]),
      [
        ['Anticirce', false],
        ['Circe', true],
        ['Defence', false],
        ['Madrasi', false],
        ['MaxSolutions', false]
      ]
    );
    h.unmount();
  });

  test('arrow keys open the list and move the highlight within its bounds', () => {
    const { h } = setup();
    const down = press('ArrowDown');
    actSync(() => h.current.onComboKey(down.event));
    assert.equal(h.current.open, true);
    assert.equal(h.current.active, 1);
    assert.deepEqual(down.prevented, [true]);
    for (let i = 0; i < 10; i++)
      actSync(() => h.current.onComboKey(press('ArrowDown').event));
    assert.equal(h.current.active, 4);
    for (let i = 0; i < 10; i++)
      actSync(() => h.current.onComboKey(press('ArrowUp').event));
    assert.equal(h.current.active, 0);
    h.unmount();
  });

  test('arrow keys with no matches keep the highlight at zero', () => {
    const { h } = setup();
    actSync(() => h.current.setQuery('zzz'));
    actSync(() => h.current.onComboKey(press('ArrowDown').event));
    assert.equal(h.current.active, 0);
    h.unmount();
  });

  test('the highlight returns to the top when the search term changes', () => {
    const { h } = setup();
    actSync(() => h.current.onComboKey(press('ArrowDown').event));
    assert.equal(h.current.active, 1);
    actSync(() => h.current.setQuery('m'));
    assert.equal(h.current.active, 0);
    h.unmount();
  });

  test('enter adds the highlighted option when the list is open', () => {
    const { h, changes } = setup();
    actSync(() => h.current.onComboKey(press('ArrowDown').event));
    const enter = press('Enter');
    actSync(() => h.current.onComboKey(enter.event));
    assert.deepEqual(changes, ['Circe']);
    assert.deepEqual(enter.prevented, [true]);
    h.unmount();
  });

  test('enter with typed text adds that text, with parameters when it contains a space', () => {
    const { h, changes } = setup('', OPTION_GRAMMAR);
    actSync(() => h.current.setQuery('Defence 4'));
    actSync(() => h.current.onComboKey(press('Enter').event));
    assert.deepEqual(changes, ['Defence 4']);
    h.unmount();
  });

  test('enter with unknown typed text shows the notice and changes nothing', () => {
    const { h, changes } = setup();
    actSync(() => h.current.setQuery('Bogus'));
    actSync(() => h.current.onComboKey(press('Enter').event));
    assert.deepEqual(changes, []);
    assert.equal(
      h.current.notice,
      'Popeye does not recognise “Bogus”, or the abbreviation is ambiguous.'
    );
    h.unmount();
  });

  test('enter on an empty closed combobox does nothing', () => {
    const { h, changes } = setup();
    actSync(() => h.current.onComboKey(press('Enter').event));
    assert.deepEqual(changes, []);
    assert.equal(h.current.notice, '');
    h.unmount();
  });

  test('escape closes the list', () => {
    const { h } = setup();
    actSync(() => h.current.setOpen(true));
    actSync(() => h.current.onComboKey(press('Escape').event));
    assert.equal(h.current.open, false);
    h.unmount();
  });

  test('backspace on an empty query removes the last item only', () => {
    const { h, changes } = setup('Circe\nMadrasi');
    actSync(() => h.current.setQuery('x'));
    actSync(() => h.current.onComboKey(press('Backspace').event));
    assert.deepEqual(changes, []);
    actSync(() => h.current.setQuery(''));
    actSync(() => h.current.onComboKey(press('Backspace').event));
    assert.deepEqual(changes, ['Circe']);
    h.unmount();
  });

  test('backspace with no items does nothing', () => {
    const { h, changes } = setup('');
    actSync(() => h.current.onComboKey(press('Backspace').event));
    assert.deepEqual(changes, []);
    h.unmount();
  });

  test('the combobox element is passed to function refs and stored', () => {
    const { h, refCalls } = setup();
    const element = {} as HTMLInputElement;
    h.current.setComboRef(element);
    assert.equal(h.current.comboRef.current, element);
    assert.deepEqual(refCalls, [element]);
    h.unmount();
  });

  test('object refs receive the element too', () => {
    const target = { current: null as HTMLInputElement | null };
    const h = renderHook(() =>
      useKeywordEditor({
        keywords: KEYWORDS,
        grammar: CONDITION_GRAMMAR,
        value: '',
        onChange: () => {},
        inputRef: target
      })
    );
    const element = {} as HTMLInputElement;
    h.current.setComboRef(element);
    assert.equal(target.current, element);
    h.current.setComboRef(null);
    assert.equal(target.current, null);
    h.unmount();
  });

  test('a new grammar re-reads the same text', () => {
    const { h } = setup('Defence', CONDITION_GRAMMAR);
    assert.deepEqual(h.current.items, [{ keyword: null, text: 'Defence' }]);
    h.rerender({ value: 'Defence', grammar: OPTION_GRAMMAR });
    assert.deepEqual(h.current.items, [
      { keyword: 'Defence', text: 'Defence' }
    ]);
    h.unmount();
  });
});

function applied(fen: string, fields: ProblemFields): string {
  const result = applyProblem(fen, fields);
  if (result.error) throw new Error(result.error.message);
  return result.value;
}

describe('problem model', () => {
  const emptyMetadata = {
    author: '',
    title: '',
    origin: '',
    remark: '',
    twin: ''
  };
  const problem = (extra: Partial<ProblemFields> = {}): ProblemFields => ({
    stipulation: '',
    structured: false,
    conditions: '',
    options: '',
    metadata: emptyMetadata,
    ...extra
  });

  test('a missing command list reads as an empty problem', () => {
    assert.deepEqual(readProblem(null), problem());
    assert.deepEqual(readProblem('[]'), problem());
  });

  test('commands are grouped by keyword and joined by newlines', () => {
    const commands = [
      { keyword: 'stipulation', value: 'h#2' },
      { keyword: 'condition', value: 'Circe' },
      { keyword: 'condition', value: 'Madrasi' },
      { keyword: 'option', value: 'Defence 2' },
      { keyword: 'author', value: 'A. Composer' },
      { keyword: 'twin', value: 'a) Diagram' },
      { keyword: 'twin', value: 'b) Move' },
      { keyword: 'unrelated', value: 'ignored' }
    ];
    assert.deepEqual(readProblem(JSON.stringify(commands)), {
      stipulation: 'h#2',
      structured: false,
      conditions: 'Circe\nMadrasi',
      options: 'Defence 2',
      metadata: {
        ...emptyMetadata,
        author: 'A. Composer',
        twin: 'a) Diagram\nb) Move'
      }
    });
  });

  test('a structured stipulation is flagged as such', () => {
    const read = readProblem(
      JSON.stringify([{ keyword: 'sstipulation', value: 'h#2' }])
    );
    assert.equal(read.stipulation, 'h#2');
    assert.equal(read.structured, true);
  });

  test('dirtiness is detected for every field', () => {
    const base = problem();
    assert.equal(isProblemDirty(base, problem()), false);
    const changes: Partial<ProblemFields>[] = [
      { stipulation: 'h#2' },
      { structured: true },
      { conditions: 'Circe' },
      { options: 'Defence' },
      ...(['author', 'title', 'origin', 'remark', 'twin'] as const).map(
        (key) => ({ metadata: { ...emptyMetadata, [key]: 'x' } })
      )
    ];
    for (const change of changes)
      assert.equal(
        isProblemDirty(base, problem(change)),
        true,
        JSON.stringify(change)
      );
  });

  test('applying to an invalid position is refused', () => {
    assert.deepEqual(applyProblem('nonsense', problem()), {
      error: {
        field: 'position',
        message: 'Correct the position notation before applying this problem.'
      }
    });
  });

  test('unknown conditions and options name the offending token', () => {
    assert.deepEqual(
      applyProblem(FEN_A, problem({ conditions: 'Circe\nBogus' })),
      {
        error: {
          field: 'conditions',
          message:
            'Popeye does not recognise the condition “Bogus”, or the abbreviation is ambiguous.'
        }
      }
    );
    assert.deepEqual(applyProblem(FEN_A, problem({ options: 'Nonsense' })), {
      error: {
        field: 'options',
        message:
          'Popeye does not recognise the option “Nonsense”, or the abbreviation is ambiguous.'
      }
    });
  });

  test('a valid problem serialises and reads back unchanged', () => {
    const draft = problem({
      stipulation: ' h#2 ',
      conditions: 'Circe\r\n\r\n  Madrasi  ',
      options: 'Defence 2',
      metadata: {
        ...emptyMetadata,
        author: 'A. Composer',
        remark: 'line 1\nline 2'
      }
    });
    const value = applied(FEN_A, draft);
    assert.equal(validateFEN(value), true);
    assert.deepEqual(
      readProblem(JSON.stringify(positionContext(value).commands)),
      {
        ...draft,
        stipulation: 'h#2',
        conditions: 'Circe\nMadrasi',
        metadata: { ...draft.metadata }
      }
    );
  });

  test('a structured stipulation is written as sstipulation', () => {
    const value = applied(
      FEN_A,
      problem({ stipulation: 'h#2', structured: true })
    );
    assert.deepEqual(positionContext(value).commands, [
      { keyword: 'sstipulation', value: 'h#2' }
    ]);
  });

  test('applying again replaces every earlier problem command', () => {
    const first = applied(
      FEN_A,
      problem({
        stipulation: 'h#2',
        conditions: 'Circe',
        options: 'Defence 2',
        metadata: { ...emptyMetadata, author: 'Old', twin: 'Rotate 90' }
      })
    );
    const second = applied(first, problem({ stipulation: '#3' }));
    assert.deepEqual(positionContext(second).commands, [
      { keyword: 'stipulation', value: '#3' }
    ]);
    assert.equal(
      parseFEN(second).flat().join(''),
      parseFEN(FEN_A).flat().join('')
    );
  });

  test('an empty draft strips every problem command', () => {
    const first = applied(
      FEN_A,
      problem({ stipulation: 'h#2', conditions: 'Circe' })
    );
    const cleared = applied(first, problem());
    assert.deepEqual(positionContext(cleared).commands, []);
  });

  test('the status line reflects error, dirty and saved states', () => {
    assert.deepEqual(
      problemStatus({ field: 'position', message: 'Bad position' }, true, true),
      { state: 'error', status: 'Bad position' }
    );
    assert.deepEqual(
      problemStatus({ field: 'conditions', message: 'x' }, false, false),
      { state: 'error', status: 'Review the highlighted section.' }
    );
    assert.deepEqual(problemStatus(null, true, true), {
      state: 'dirty',
      status: 'Changes are not on the board yet.'
    });
    assert.deepEqual(problemStatus(null, false, true), {
      state: 'saved',
      status: 'Applied to the board.'
    });
    assert.deepEqual(problemStatus(null, false, false), {
      state: 'saved',
      status: 'The board shows this problem.'
    });
  });
});

describe('problem draft', () => {
  const withProblem = (fen: string, fields: Partial<ProblemFields>) =>
    applied(fen, {
      stipulation: '',
      structured: false,
      conditions: '',
      options: '',
      metadata: { author: '', title: '', origin: '', remark: '', twin: '' },
      ...fields
    });
  const SOLVED = withProblem(FEN_A, {
    stipulation: 'h#2',
    conditions: 'Circe'
  });

  function setup(fen: string) {
    const applied: string[] = [];
    const h = renderHook(
      (value: string) =>
        useProblemDraft(value, (position) => applied.push(position)),
      fen
    );
    return { h, applied };
  }

  test('the draft starts from the commands of the position and is clean', () => {
    const { h } = setup(SOLVED);
    assert.equal(h.current.draft.stipulation, 'h#2');
    assert.equal(h.current.draft.conditions, 'Circe');
    assert.equal(h.current.isDirty, false);
    assert.deepEqual(
      [h.current.state, h.current.status],
      ['saved', 'The board shows this problem.']
    );
    h.unmount();
  });

  test('editing makes the draft dirty and saving applies it exactly once', () => {
    const { h, applied } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: '#3' }));
    assert.equal(h.current.isDirty, true);
    assert.equal(h.current.state, 'dirty');
    actSync(() => h.current.saveProblem());
    assert.equal(applied.length, 1);
    assert.equal(positionContext(applied[0] ?? '').commands?.[0]?.value, '#3');
    assert.equal(h.current.isDirty, false);
    assert.equal(h.current.status, 'Applied to the board.');
    actSync(() => h.current.saveProblem());
    assert.equal(applied.length, 1);
    h.unmount();
  });

  test('saving an untouched draft does nothing', () => {
    const { h, applied } = setup(SOLVED);
    actSync(() => h.current.saveProblem());
    assert.deepEqual(applied, []);
    h.unmount();
  });

  test('setters update their own field, and metadata merges without losing others', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.setConditions('Madrasi'));
    actSync(() => h.current.setOptions('Defence 1'));
    actSync(() => h.current.updateMetadata('author', 'Me'));
    actSync(() => h.current.updateMetadata('title', 'Study'));
    assert.equal(h.current.draft.conditions, 'Madrasi');
    assert.equal(h.current.draft.options, 'Defence 1');
    assert.equal(h.current.draft.metadata.author, 'Me');
    assert.equal(h.current.draft.metadata.title, 'Study');
    h.unmount();
  });

  test('an invalid field blocks the save, reports the error and focuses that input', () => {
    const { h, applied } = setup(SOLVED);
    let focused = 0;
    Reflect.set(h.current.refs.conditions, 'current', {
      focus: () => focused++
    });
    actSync(() => h.current.setConditions('Bogus'));
    actSync(() => h.current.saveProblem());
    assert.deepEqual(applied, []);
    assert.equal(focused, 1);
    assert.equal(h.current.state, 'error');
    assert.equal(
      h.current.fieldError('conditions'),
      'Popeye does not recognise the condition “Bogus”, or the abbreviation is ambiguous.'
    );
    assert.equal(h.current.fieldError('options'), null);
    h.unmount();
  });

  test('editing after an error clears it and a corrected draft then applies', () => {
    const { h, applied } = setup(SOLVED);
    actSync(() => h.current.setConditions('Bogus'));
    actSync(() => h.current.saveProblem());
    actSync(() => h.current.setConditions('Madrasi'));
    assert.equal(h.current.error, null);
    actSync(() => h.current.saveProblem());
    assert.equal(applied.length, 1);
    h.unmount();
  });

  test('a position-level error does not try to focus an input', () => {
    const { h, applied } = setup('broken');
    actSync(() => h.current.update({ stipulation: 'h#2' }));
    actSync(() => h.current.saveProblem());
    assert.deepEqual(applied, []);
    assert.equal(h.current.error?.field, 'position');
    assert.equal(
      h.current.status,
      'Correct the position notation before applying this problem.'
    );
    h.unmount();
  });

  test('discard restores the last saved draft and clears the error', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.setConditions('Bogus'));
    actSync(() => h.current.saveProblem());
    actSync(() => h.current.discard());
    assert.equal(h.current.draft.conditions, 'Circe');
    assert.equal(h.current.error, null);
    assert.equal(h.current.isDirty, false);
    h.unmount();
  });

  test('a position with different commands reloads the draft and drops pending edits', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: 'edited' }));
    h.rerender(
      withProblem(FEN_A, { stipulation: '#5', conditions: 'Madrasi' })
    );
    assert.equal(h.current.draft.stipulation, '#5');
    assert.equal(h.current.draft.conditions, 'Madrasi');
    assert.equal(h.current.isDirty, false);
    h.unmount();
  });

  test('a board-only change with the same commands keeps the edits in progress', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: 'edited' }));
    h.rerender(withProblem(FEN_B, { stipulation: 'h#2', conditions: 'Circe' }));
    assert.equal(h.current.draft.stipulation, 'edited');
    assert.equal(h.current.isDirty, true);
    h.unmount();
  });

  test('an invalid position keeps the current draft instead of resetting it', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: 'edited' }));
    h.rerender('garbage');
    assert.equal(h.current.draft.stipulation, 'edited');
    h.unmount();
  });
});

describe('grid columns', () => {
  const noElement = { current: null };
  type ResizeEntry = { contentRect: { width: number; height: number } };
  function stubGrid(widths: { clientWidth: number; template: string }) {
    const observers: {
      callback: (entries: ResizeEntry[]) => void;
      observed: unknown[];
      disconnected: number;
    }[] = [];
    const styleReads: string[] = [];
    stubGlobal(
      'ResizeObserver',
      class {
        readonly record = {
          callback: null as unknown as (entries: ResizeEntry[]) => void,
          observed: [] as unknown[],
          disconnected: 0
        };
        constructor(callback: (entries: ResizeEntry[]) => void) {
          this.record.callback = callback;
          observers.push(this.record);
        }
        observe(target: unknown) {
          this.record.observed.push(target);
        }
        disconnect() {
          this.record.disconnected++;
        }
      }
    );
    const grid = { ...widths, clientHeight: 200 };
    stubGlobal('getComputedStyle', (element: typeof grid) => {
      styleReads.push(element.template);
      return { gridTemplateColumns: element.template };
    });
    const ref = { current: grid as unknown as HTMLElement };
    return { grid, ref, observers, styleReads };
  }

  test('the first measurement counts the tracks of the grid template', () => {
    const { grid, ref, observers } = stubGrid({
      clientWidth: 600,
      template: '100px 100px 100px 100px 100px 100px'
    });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(h.current, 6);
    assert.deepEqual(
      observers.map(({ observed }) => observed),
      [[grid]]
    );
    h.unmount();
  });

  test('an unmeasurable grid keeps the initial column count', () => {
    const { ref } = stubGrid({ clientWidth: 0, template: '1fr 1fr' });
    const h = renderHook(() => useGridColumns(ref, 5));
    assert.equal(h.current, 5);
    h.unmount();
  });

  test('the default initial count is eight', () => {
    const { ref } = stubGrid({ clientWidth: 0, template: '1fr' });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(h.current, 8);
    h.unmount();
  });

  test('a missing element observes nothing', () => {
    const { observers } = stubGrid({ clientWidth: 600, template: '1fr' });
    const h = renderHook(() => useGridColumns(noElement, 3));
    assert.equal(h.current, 3);
    assert.deepEqual(observers, []);
    h.unmount();
  });

  test('resizes recount columns when either dimension changes and ignore zero widths', () => {
    const { grid, ref, observers, styleReads } = stubGrid({
      clientWidth: 600,
      template: '1fr 1fr 1fr'
    });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(h.current, 3);
    assert.equal(styleReads.length, 1);
    const resize = (width: number, height: number, template: string) =>
      actSync(() => {
        grid.template = template;
        observers[0]?.callback([{ contentRect: { width, height } }]);
      });
    resize(600, 200, '1fr');
    assert.equal(h.current, 3);
    assert.equal(styleReads.length, 1);
    resize(0, 0, '1fr');
    assert.equal(h.current, 3);
    resize(600, 400, '1fr 1fr');
    assert.equal(h.current, 2);
    resize(300, 400, '1fr');
    assert.equal(h.current, 1);
    assert.equal(styleReads.length, 3);
    actSync(() => observers[0]?.callback([]));
    assert.equal(h.current, 1);
    h.unmount();
  });

  test('unmounting disconnects the observer', () => {
    const { ref, observers } = stubGrid({
      clientWidth: 600,
      template: '1fr'
    });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(observers[0]?.disconnected, 0);
    h.unmount();
    assert.equal(observers[0]?.disconnected, 1);
  });
});

describe('piece preferences', () => {
  function setup() {
    const storage = memoryStorage();
    stubGlobal(
      'window',
      Object.assign(new EventTarget(), { localStorage: storage })
    );
    return storage;
  }

  test('piece sets sort by popularity by default and by name on request', () => {
    setup();
    const h = renderHook(() => usePieceSort());
    assert.equal(h.current.pieceSort, 'popular');
    assert.deepEqual(
      h.current.sortedPieceSets.slice(0, 3).map(({ id }) => id),
      ['cburnett', 'merida', 'staunty']
    );
    actSync(() => h.current.setPieceSort('name'));
    assert.deepEqual(
      h.current.sortedPieceSets.slice(0, 3).map(({ id }) => id),
      ['california', 'cardinal', 'cburnett']
    );
    assert.equal(h.current.sortedPieceSets.length, 20);
    h.unmount();
  });

  test('the stored sort preference is restored', () => {
    setup().setItem('cv_piece_sort', '"name"');
    const h = renderHook(() => usePieceSort());
    assert.equal(h.current.pieceSort, 'name');
    h.unmount();
  });

  test('the board piece set defaults to cburnett and selection is stored and synced', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const storage = setup();
    const synced: unknown[][] = [];
    stubProperty(syncStorage, 'get', async () => null);
    stubProperty(syncStorage, 'set', async (...args: unknown[]) => {
      synced.push(args);
    });
    const h = renderHook(() => useBoardPieceSet('account-1'));
    assert.equal(h.current[0], 'cburnett');
    actSync(() => h.current[1]('merida'));
    assert.equal(h.current[0], 'merida');
    assert.deepEqual(synced, [['chess-piece-style', '"merida"']]);
    t.mock.timers.tick(300);
    assert.equal(storage.getItem('chess-piece-style'), '"merida"');
    h.unmount();
  });

  test('selecting an unknown id falls back to the default', () => {
    setup();
    stubProperty(syncStorage, 'get', async () => null);
    stubProperty(syncStorage, 'set', async () => {});
    const h = renderHook(() => useBoardPieceSet('account-1'));
    actSync(() => h.current[1]('merida'));
    for (const hostile of ['../../etc/passwd', '', 'MERIDA', 'constructor'])
      actSync(() => h.current[1](hostile));
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
  });

  test('a synced choice replaces the local one, normalised', async () => {
    setup();
    stubProperty(syncStorage, 'get', async () => ({ value: '"staunty"' }));
    const h = renderHook(() => useBoardPieceSet('account-1'));
    await actAsync(nextTask);
    assert.equal(h.current[0], 'staunty');
    h.unmount();
  });

  test('a stored piece set that is not offered is replaced by the default', () => {
    setup().setItem('chess-piece-style', '"../../evil"');
    stubProperty(syncStorage, 'get', async () => null);
    const h = renderHook(() => useBoardPieceSet('account-1'));
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
  });

  test('a hostile synced value is replaced by the default', async () => {
    const storage = setup();
    storage.setItem('chess-piece-style', '"merida"');
    stubProperty(syncStorage, 'get', async () => ({ value: '"<img src=x>"' }));
    const h = renderHook(() => useBoardPieceSet('account-1'));
    assert.equal(h.current[0], 'merida');
    await actAsync(nextTask);
    assert.equal(h.current[0], 'cburnett');
    h.unmount();
  });

  test('a sync answer that arrives after unmount is ignored', async () => {
    setup();
    const gate = deferred<{ value: string }>();
    stubProperty(syncStorage, 'get', () => gate.promise);
    const h = renderHook(() => useBoardPieceSet('account-1'));
    h.unmount();
    gate.resolve({ value: '"staunty"' });
    await actAsync(nextTask);
    assert.equal(h.current[0], 'cburnett');
  });

  test('a saved choice cannot replace a selection made while it loads', async () => {
    setup();
    const gate = deferred<{ value: string }>();
    stubProperty(syncStorage, 'get', () => gate.promise);
    stubProperty(syncStorage, 'set', async () => 'ok');
    const h = renderHook(() => useBoardPieceSet('account-1'));
    actSync(() => h.current[1]('merida'));
    gate.resolve({ value: '"staunty"' });
    await actAsync(nextTask);
    assert.equal(h.current[0], 'merida');
    h.unmount();
  });

  test('a failing sync write is logged and does not break selection', async (t) => {
    const log = captureConsole(t, 'error');
    setup();
    stubProperty(syncStorage, 'get', async () => null);
    stubProperty(syncStorage, 'set', () => {
      throw new Error('sync down');
    });
    const h = renderHook(() => useBoardPieceSet('account-1'));
    actSync(() => h.current[1]('merida'));
    assert.equal(h.current[0], 'merida');
    assert.equal(log().length, 1);
    h.unmount();
  });
});
