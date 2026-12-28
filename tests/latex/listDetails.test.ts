import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h, type ReactElement } from 'react';

import type { ActiveHistoryEntry } from '@/lib/types';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import {
  listProjects,
  storeProject
} from '@/modules/latex/project/projectLibrary';
import { DEFAULT_SETTINGS } from '@/modules/latex/project/projectModel';
import { type LatexProject } from '@/modules/latex/project/projectModel';
import { DiagramRow } from '@/views/latex/components/DiagramNavigator/DiagramRow';
import { HistoryPicker } from '@/views/latex/components/DiagramNavigator/HistoryPicker';
import { PreviewCard } from '@/views/latex/components/PreviewPanel/PreviewCard';
import { ProjectsDialog } from '@/views/latex/components/ProjectBar/ProjectsDialog';

import { resetBrowser, settle } from '@tests/support/appHarness';
import { actAsync, actSync } from '@tests/support/dom';
import {
  cleanup,
  render as renderPlain,
  screen,
  user
} from '@tests/support/domEnvironment';
import { installFakeIndexedDb } from '@tests/support/fakeIndexedDb';
import {
  captureConsole,
  restoreStubs,
  stubProperty
} from '@tests/support/globals';

beforeEach(async () => {
  installFakeIndexedDb();
  await resetBrowser();
});
afterEach(() => {
  cleanup();
  restoreStubs();
});

const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';
const NEUTRAL = '8/8/8/3k4/8/4K3/3Q4/7-q w - - 0 1';
const render = (child: ReactElement) =>
  renderPlain(h(BoardAppearanceProvider, null, child));
const text = (selector: string) =>
  document.querySelector(selector)?.textContent ?? null;
const texts = (selector: string) =>
  [...document.querySelectorAll(selector)].map((item) => item.textContent);

describe('a row of the diagram list', () => {
  const row = (
    position: object = {},
    { fen = FEN, settings = {}, selected = false } = {}
  ) => {
    render(
      h(DiagramRow, {
        position: createPosition(fen, position),
        index: 1,
        selected,
        checked: false,
        onCheck: () => {},
        settings: { ...DEFAULT_SETTINGS, ...settings },
        onSelect: () => {}
      })
    );
    const found = {
      title: text('.rowTitle'),
      details: text('.rowDetails'),
      facts: texts('.rowFacts > span'),
      current: document
        .querySelector('.rowButton')!
        .getAttribute('aria-current')
    };
    const invalid = document.querySelectorAll('[data-invalid]').length;
    cleanup();
    return { ...found, invalid };
  };

  test('without credits it is named by its number', () => {
    assert.deepEqual(row(), {
      title: 'Diagram 2',
      details: 'No credits yet',
      facts: ['(2+1)', 'White to move'],
      current: null,
      invalid: 0
    });
    assert.equal(row({}, { selected: true }).current, 'true');
    assert.deepEqual(row({}, { fen: NEUTRAL }).facts, [
      '(2+1+1)',
      'White to move'
    ]);
  });

  test('a problem shows its caption or author, then the first other credit', () => {
    const credits = { author: 'Loyd', source: 'Monthly', award: '1st' };
    const full = row({ ...credits, stipulation: '#2' });
    assert.deepEqual(
      [full.title, full.details, full.facts[0]],
      ['Loyd', 'Monthly', '#2']
    );
    const captioned = row({ ...credits, caption: 'A classic' });
    assert.deepEqual(
      [captioned.title, captioned.details],
      ['A classic', 'Loyd · Monthly']
    );
    assert.equal(
      row({ author: 'Loyd', award: '1st', remark: 'C+' }).details,
      '1st · C+'
    );
    assert.equal(row({ author: 'Loyd' }).details, '');
  });

  test('a game shows its players and event', () => {
    const game = {
      captionStyle: 'game',
      white: 'Kasparov',
      black: 'Topalov',
      event: 'Wijk aan Zee',
      date: '1999',
      stipulation: '#2',
      caption: 'after 23...Qxd4'
    };
    const shown = row(game);
    assert.deepEqual(
      [shown.title, shown.details, shown.facts],
      ['Kasparov – Topalov', 'Wijk aan Zee · 1999', ['(2+1)', 'White to move']]
    );
    assert.equal(
      row({ ...game, event: '', date: '' }).details,
      'after 23...Qxd4'
    );
    assert.equal(
      row(
        { white: 'Kasparov', author: 'Loyd' },
        { settings: { captionStyle: 'game' } }
      ).title,
      'Kasparov'
    );
  });

  test('a broken position says what is wrong instead', () => {
    const broken = row({}, { fen: 'nonsense' });
    assert.equal(broken.invalid, 1);
    assert.deepEqual(broken.facts, []);
    assert.equal(broken.details, 'The board must have 8 ranks.');
  });
});

describe('the caption around a previewed diagram', () => {
  const card = (position: object, settings: object, fen = FEN) => {
    render(
      h(PreviewCard, {
        position: createPosition(fen, position),
        number: 3,
        settings: { ...DEFAULT_SETTINGS, ...settings }
      })
    );
  };
  const classes = () =>
    [...document.querySelectorAll('.caption p')].map((line) => [
      line.className,
      line.textContent
    ]);

  test('gives every line its own weight and leaves out empty ones', () => {
    card(
      { author: 'Loyd', source: 'Monthly', stipulation: '#2' },
      { latexPackage: 'skak', captionStyle: 'problem', numbering: true }
    );
    assert.deepEqual(classes(), [
      ['captionHeading', 'No. 3'],
      ['captionAuthor', 'Loyd'],
      ['captionCredit', 'Monthly']
    ]);
    assert.equal(text('.captionSides'), '(2+1)#2');
    assert.equal(
      document.querySelector('.captionSides')!.getAttribute('data-emphasis'),
      'true'
    );
    assert.equal(text('.captionCenter'), null);
    assert.equal(text('.captionAfter'), null);
  });

  test('names the players of a game as authors', () => {
    card(
      { white: 'Kasparov', black: 'Topalov' },
      { latexPackage: 'skak', captionStyle: 'game', numbering: false }
    );
    assert.deepEqual(classes(), [['captionAuthor', 'Kasparov – Topalov']]);
  });

  test('keeps the sides when only one of them is filled', () => {
    const settings = {
      latexPackage: 'skak',
      captionStyle: 'problem',
      numbering: false
    };
    card({}, { ...settings, pieceCount: true });
    assert.equal(text('.captionSides'), '(2+1)');
    cleanup();
    card({ stipulation: '#2' }, { ...settings, pieceCount: false });
    assert.equal(text('.captionSides'), '#2');
    cleanup();
    card({ twins: 'b) e4' }, { ...settings, pieceCount: false });
    assert.equal(text('.captionSides'), null);
    assert.match(text('.captionAfter')!, /b\) e4/);
  });

  test('lists the problem only for a position that can be drawn', () => {
    card({}, {}, 'nonsense');
    assert.equal(document.querySelectorAll('.composition').length, 0);
    cleanup();
    card({}, {});
    assert.equal(document.querySelectorAll('.composition').length, 1);
    assert.equal(document.querySelectorAll('.captionCenter').length, 0);
  });

  test('prints a study in the middle', () => {
    card(
      { stipulation: 'Win' },
      { latexPackage: 'skak', captionStyle: 'study', pieceCount: false }
    );
    assert.equal(text('.captionCenter'), 'Win');
    assert.equal(text('.captionSides'), null);
  });
});

describe('choosing positions from the history', () => {
  const entry = (id: number, title?: string) =>
    ({
      id,
      fen: `8/8/8/8/8/8/8/K6k w - - 0 ${id}`,
      createdAt: id,
      lastActiveAt: id,
      source: 'manual',
      isFavorite: false,
      ...(title !== undefined && { title })
    }) as ActiveHistoryEntry;

  const open = (entries: ActiveHistoryEntry[], room = 2) => {
    const calls: unknown[] = [];
    render(
      h(HistoryPicker, {
        entries,
        room,
        settings: DEFAULT_SETTINGS,
        onAdd: (fens) => void calls.push(fens),
        onClose: () => void calls.push('closed')
      })
    );
    return calls;
  };
  const boxes = () => screen.getAllByRole('checkbox');
  const add = () => document.querySelector('.primary') as HTMLButtonElement;

  test('stops at the free places and keeps the order of the list', () => {
    const calls = open([entry(1, ' Study '), entry(2, ' '), entry(3)]);
    assert.deepEqual(texts('.historyTitle'), [
      'Study',
      'Untitled position',
      'Untitled position'
    ]);
    assert.equal(text('.status'), '');
    assert.equal(add().disabled, true);
    user.click(boxes()[2]!);
    assert.equal(text('.status'), '1 selected');
    assert.equal(add().textContent, 'Add diagram');
    assert.equal(document.querySelectorAll('[data-checked]').length, 1);
    assert.deepEqual(
      boxes().map(({ disabled }) => disabled),
      [false, false, false]
    );
    user.click(boxes()[0]!);
    assert.deepEqual(
      boxes().map(({ disabled }) => disabled),
      [false, true, false]
    );
    assert.equal(add().textContent, 'Add 2 diagrams');
    user.click(add());
    assert.deepEqual(calls, [[entry(1).fen, entry(3).fen], 'closed']);
  });

  test('two quick choices do not take more than the free places', () => {
    open([entry(1), entry(2)], 1);
    const [first, second] = boxes();
    actSync(() => {
      user.click(first!);
      user.click(second!);
    });
    assert.equal(text('.status'), '1 selected');
  });

  test('says where positions come from while there are none', () => {
    open([]);
    assert.equal(
      text('.hint'),
      'Positions you open in the editor appear here.'
    );
    assert.equal(document.querySelectorAll('ul').length, 0);
    cleanup();
    open([entry(1)]);
    assert.equal(text('.hint'), null);
  });
});

describe('the saved projects', () => {
  const project = (title: string, diagrams: number): LatexProject => ({
    ...createDefaultProject(),
    settings: { ...DEFAULT_SETTINGS, title },
    positions: Array.from({ length: diagrams }, () => createPosition(FEN))
  });
  const open = async (current: LatexProject) => {
    render(h(ProjectsDialog, { current, onOpen: () => {}, onClose: () => {} }));
    const waiting = text('.status');
    await actAsync(() => settle(50));
    return waiting;
  };

  test('are read once and counted in words', async () => {
    const [one, other] = [project(' First ', 1), project('Second', 2)];
    await storeProject(other, 5);
    assert.equal(await open(one), 'Loading projects…');
    assert.deepEqual(texts('.name'), ['First', 'Second']);
    assert.equal(texts('.meta')[0], '1 diagram');
    assert.match(texts('.meta')[1]!, /^2 diagrams · Edited /);
    assert.equal(text('.status'), null);
    assert.equal(document.querySelectorAll('[data-deleted]').length, 0);
    assert.equal(
      document.querySelector('[role="dialog"]')!.className,
      'dialog dialogNarrow'
    );
  });

  test('a deleted one is marked and can be put back with its date', async () => {
    const other = project('Second', 2);
    await storeProject(other, 5);
    await open(project('First', 1));
    const press = async (name: string) => {
      user.click(screen.getByRole('button', { name }));
      await actAsync(() => settle(50));
    };
    const icon = () =>
      document
        .querySelector('.iconButton svg')!
        .getAttribute('class')!
        .split(' ')[1];
    const title = () =>
      document.querySelector('.iconButton')!.getAttribute('title');
    assert.deepEqual([icon(), title()], ['lucide-trash-2', 'Delete']);
    await press('Delete Second');
    assert.equal((await listProjects()).length, 0);
    assert.equal(document.querySelectorAll('[data-deleted]').length, 1);
    assert.deepEqual([icon(), title()], ['lucide-rotate-ccw', 'Restore']);
    await press('Restore Second');
    assert.deepEqual(
      (await listProjects()).map(({ id, updatedAt }) => [id, updatedAt]),
      [[other.id, 5]]
    );
  });

  test('says when there are no others or they cannot be read', async (t) => {
    await open(project('First', 1));
    assert.equal(
      text('.status'),
      'No other projects yet. New starts one and keeps this project here.'
    );
    cleanup();
    captureConsole(t, 'error');
    stubProperty(globalThis, 'indexedDB', {
      open: () => {
        throw new Error('blocked');
      }
    } as never);
    await open(project('First', 1));
    assert.equal(
      text('[role="alert"]'),
      'Saved projects could not be read in this browser.'
    );
    assert.equal(document.querySelectorAll('.status').length, 1);
  });
});
