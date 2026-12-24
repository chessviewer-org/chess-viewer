import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, useState } from 'react';

import { createLucideIcon } from '@/assets/icons/createIcon';
import { DownloadAnalysisButton } from '@/modules/analysis/components/DownloadAnalysisButton';
import { DragProvider } from '@/modules/editor/components/DragProvider';
import { NamedPieceTile } from '@/modules/fairy/NamedPieceTile';
import type { PaletteTab } from '@/modules/fairy/SymbolPalette/fairyPaletteModel';
import { PaletteTabs } from '@/modules/fairy/SymbolPalette/PaletteTabs';
import { AvatarInitial } from '@/ui/AvatarInitial';
import { CardBadges } from '@/views/history/components/CardBadges';
import type { FENHistoryEntry } from '@/views/history/components/historyCardTypes';
import { CommandLine } from '@/views/latex/components/ExportCard/CommandLine';

import { settle } from '@tests/support/appHarness';
import {
  cleanup,
  clipboard,
  downloads,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { restoreStubs } from '@tests/support/globals';

const button = (name: string | RegExp) => screen.getByRole('button', { name });

afterEach(() => {
  cleanup();
  restoreStubs();
});

describe('icon', () => {
  const Icon = createLucideIcon('star', [['path', { d: 'M0 0' }]]) as (
    props: Record<string, unknown>
  ) => null;
  const attributes = (props: Record<string, unknown>) => {
    const { container } = render(h(Icon, props));
    const svg = container.querySelector('svg')!;
    const read = ['width', 'height', 'stroke', 'stroke-width', 'class'].map(
      (name) => svg.getAttribute(name)
    );
    assert.equal(svg.querySelectorAll('path').length, 1);
    cleanup();
    return read;
  };

  test('is 24 pixels with a 2 pixel line unless told otherwise', () => {
    assert.deepEqual(attributes({}), [
      '24',
      '24',
      'currentColor',
      '2',
      'lucide lucide-star'
    ]);
    assert.deepEqual(
      attributes({ size: 48, color: 'red', strokeWidth: 3, className: 'x' }),
      ['48', '48', 'red', '3', 'lucide lucide-star x']
    );
  });

  test('an absolute line keeps its width at any size', () => {
    assert.equal(attributes({ size: 48, absoluteStrokeWidth: true })[3], '1');
    assert.equal(attributes({ size: 12, absoluteStrokeWidth: true })[3], '4');
  });
});

describe('avatar', () => {
  test('shows the first letter or a drawing', () => {
    const { container } = render(h(AvatarInitial, { displayName: 'Rasim' }));
    assert.equal(container.textContent, 'R');
    assert.equal(container.querySelectorAll('svg').length, 0);
    assert.equal(container.querySelectorAll('.avatarSm').length, 1);
    cleanup();
    const empty = render(h(AvatarInitial, { displayName: '', size: 'md' }));
    assert.equal(empty.container.querySelectorAll('svg').length, 1);
    assert.equal(empty.container.querySelectorAll('.avatarMd').length, 1);
  });
});

describe('command line', () => {
  test('copies the command and confirms it in the button', async () => {
    const { container } = render(
      h(CommandLine, { label: 'Build', command: 'latexmk main' })
    );
    const icon = () => container.querySelector('svg')!.getAttribute('class');
    assert.match(icon()!, /lucide-copy/);
    user.click(button('Copy the build command'));
    await settle();
    assert.equal(clipboard.text, 'latexmk main');
    assert.match(icon()!, /lucide-check/);
  });
});

describe('analysis download', () => {
  test('saves the text only when it is asked for', async () => {
    downloads.length = 0;
    let built = 0;
    render(
      h(DownloadAnalysisButton, {
        label: 'Save PGN',
        extension: 'pgn',
        type: 'text/plain',
        disabled: false,
        content: () => {
          built++;
          return '1. e4 *';
        }
      })
    );
    assert.equal(built, 0);
    user.click(button('Save PGN'));
    assert.equal(built, 1);
    assert.deepEqual(
      downloads.map(({ name }) => name),
      ['chessviewer-analysis.pgn']
    );
    const { blob } = downloads[0]!;
    assert.equal(await blob!.text(), '1. e4 *');
    assert.equal(blob!.type, 'text/plain;charset=utf-8');
  });
});

describe('history card badges', () => {
  const entry = (extra: Partial<FENHistoryEntry> = {}): FENHistoryEntry => ({
    id: 4,
    fen: '',
    createdAt: 1,
    lastActiveAt: Date.now(),
    source: 'manual',
    isFavorite: false,
    ...extra
  });
  function mount(
    card: FENHistoryEntry,
    { kind = 'standard', showStatus = false, isDraft = false } = {}
  ) {
    const edited: number[] = [];
    const { container } = render(
      h(CardBadges, {
        entry: card,
        kind: kind as 'standard',
        showStatus,
        isDraft,
        onEdit: (id: number) => edited.push(id)
      })
    );
    return {
      edited,
      badges: [...container.querySelector('.badges')!.children].map(
        (badge) => badge.textContent
      )
    };
  }

  test('a plain card has none', () => {
    assert.deepEqual(mount(entry()).badges, []);
  });

  test('shows the kind, draft state and at most three tags', () => {
    const tags = ['a', 'b', 'c'];
    assert.deepEqual(
      mount(entry({ tags }), { kind: 'fairy', isDraft: true }).badges,
      ['fairy', 'Draft', 'a', 'b', 'c']
    );
    cleanup();
    assert.deepEqual(mount(entry({ tags: [...tags, 'd', 'e'] })).badges, [
      'a',
      'b',
      'c',
      '+2'
    ]);
    cleanup();
    assert.equal(mount(entry(), { showStatus: true }).badges.length, 1);
  });

  test('a conflict opens the editor of its card', () => {
    const conflicts = [
      { field: 'title', value: 'x', rev: { c: 1, a: 'p', v: {} } }
    ] as NonNullable<FENHistoryEntry['conflicts']>;
    const { edited } = mount(entry({ conflicts }));
    user.click(button('Conflict'));
    assert.deepEqual(edited, [4]);
  });
});

describe('fairy palette tabs', () => {
  test('clicks and arrows change the tab and move focus', () => {
    function Tabs() {
      const [active, onSelect] = useState<PaletteTab>('symbols');
      return h(PaletteTabs, { id: 'p', active, onSelect });
    }
    const { container } = render(h(Tabs, null));
    assert.deepEqual(
      container
        .querySelector('[role="tablist"]')!
        .children.map(({ localName }) => localName),
      ['button', 'span', 'button']
    );
    const tabs = () => screen.getAllByRole('tab');
    const state = () =>
      tabs().map((tab) => [
        tab.getAttribute('aria-selected'),
        tab.getAttribute('tabindex')
      ]);
    const first = [
      ['true', '0'],
      ['false', '-1']
    ];
    assert.deepEqual(state(), first);
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft']) {
      const from = tabs().findIndex(
        (tab) => tab.getAttribute('aria-selected') === 'true'
      );
      assert.equal(user.keyDown(tabs()[from]!, key), false);
      assert.equal(tabs()[1 - from]!.getAttribute('aria-selected'), 'true');
      assert.equal(document.activeElement?.id, tabs()[1 - from]!.id);
    }
    assert.equal(user.keyDown(tabs()[0]!, 'a'), true);
    assert.deepEqual(state(), first);
    user.click(tabs()[1]!);
    assert.deepEqual(state(), [...first].reverse());
  });
});

describe('named fairy piece', () => {
  test('click selects it, Enter and Space pick it for the keyboard', () => {
    const calls: string[][] = [];
    render(
      h(
        DragProvider,
        null,
        h(NamedPieceTile, {
          piece: '{am}',
          label: 'Amazon',
          title: 'AM',
          selected: true,
          hasAttributes: false,
          image: null,
          onSelect: (piece: string) => calls.push(['select', piece]),
          onKeyboardPick: (piece: string) => calls.push(['pick', piece])
        })
      )
    );
    const tile = button('Amazon');
    assert.equal(tile.getAttribute('aria-pressed'), 'true');
    user.click(tile);
    assert.equal(user.keyDown(tile, 'Enter'), false);
    assert.equal(user.keyDown(tile, ' '), false);
    assert.equal(user.keyDown(tile, 'a'), true);
    assert.deepEqual(calls, [
      ['select', '{am}'],
      ['pick', '{am}'],
      ['pick', '{am}']
    ]);
  });
});
