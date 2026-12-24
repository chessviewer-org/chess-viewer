import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { Star } from '@/assets/icons';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import {
  ExternalLinkButton,
  FAQItem,
  MailButton
} from '@/ui/layout/Sidebar/SectionParts';
import { StudioSplit } from '@/ui/layout/StudioSplit/StudioSplit';
import { PageAction, PageHeader } from '@/ui/PageHeader/PageHeader';
import {
  DownloadActions,
  OutputSummary
} from '@/views/export/components/ExportOutput';
import { FENHistorySkeleton } from '@/views/history/components/FENHistorySkeleton';
import { StorageUsage } from '@/views/settings/components/data/StorageUsage';
import { SecurityOverview } from '@/views/settings/components/SecurityOverview';
import {
  SettingsBlock,
  SettingsCard,
  SettingsHeading
} from '@/views/settings/components/SettingsParts';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const count = (selector: string) => document.querySelectorAll(selector).length;
const counts = (node: ReturnType<typeof h>, ...selectors: string[]) => {
  render(node);
  const found = selectors.map(count);
  cleanup();
  return found;
};

describe('the frame of a page', () => {
  test('pins the navigation bar while a page with a sidebar is open', () => {
    const { classList } = document.documentElement;
    const layout = (props: object) =>
      h(PageSidebarLayout, {
        sidebar: 'Side',
        contentLabel: 'Content',
        children: 'Body',
        ...props
      });
    render(layout({}));
    assert.equal(classList.contains('navbar-pinned'), true);
    const frame = document.querySelector('.layout')!;
    assert.equal(frame.hasAttribute('data-stable-sidebar'), false);
    assert.equal(
      screen.getByRole('region', { name: 'Content' }).textContent,
      'Body'
    );
    cleanup();
    assert.equal(classList.contains('navbar-pinned'), false);
    assert.deepEqual(
      counts(layout({ stableSidebar: true }), '[data-stable-sidebar="true"]'),
      [1]
    );
  });

  test('a split page scrolls as a whole only when asked to', () => {
    const split = (props: object) =>
      h(StudioSplit, { board: 'Board', panel: 'Panel', ...props });
    assert.deepEqual(
      [
        counts(split({}), '[data-page-scroll]'),
        counts(split({ pageScroll: true }), '[data-page-scroll="true"]')
      ],
      [[0], [1]]
    );
  });

  test('the header has a place for actions only with actions', () => {
    assert.deepEqual(
      [
        counts(h(PageHeader, { title: 'T' }), '.actions'),
        counts(h(PageHeader, { title: 'T', actions: 'A' }), '.actions')
      ],
      [[0], [1]]
    );
  });

  test('an action is named by its label unless a longer name is given', () => {
    const facts = (props: object) => {
      render(h(PageAction, { icon: 'I', label: 'Save', ...props }));
      const button = screen.getByRole('button');
      const found = ['type', 'aria-label', 'data-danger'].map((name) =>
        button.getAttribute(name)
      );
      cleanup();
      return found;
    };
    assert.deepEqual(facts({}), ['button', 'Save', null]);
    assert.deepEqual(
      facts({ type: 'submit', danger: true, 'aria-label': 'Save it all' }),
      ['submit', 'Save it all', 'true']
    );
  });
});

describe('the parts of a text page', () => {
  test('a link button is neutral unless it is the main one', () => {
    const link = (props: object) =>
      counts(
        h(ExternalLinkButton, {
          href: 'https://chessviewer.test/',
          icon: Star,
          children: 'Open',
          ...props
        }),
        '.btnPrimary',
        '.btnNeutral'
      );
    assert.deepEqual(
      [link({}), link({ variant: 'primary' })],
      [
        [0, 1],
        [1, 0]
      ]
    );
  });

  test('a mail button carries its subject', () => {
    const href = (props: object) => {
      render(
        h(MailButton, {
          email: 'a@b.test',
          icon: Star,
          children: 'Write',
          ...props
        })
      );
      const address = screen.getByRole('link').getAttribute('href');
      cleanup();
      return address;
    };
    assert.deepEqual(
      [href({}), href({ subject: 'A & B' })],
      ['mailto:a@b.test', 'mailto:a@b.test?subject=A%20%26%20B']
    );
  });

  test('the arrow of a question turns with its answer', () => {
    render(h(FAQItem, { q: 'Why?', a: 'Because' }));
    const state = () => [count('.faqIconOpen'), count('.faqBody')];
    assert.deepEqual(state(), [0, 0]);
    user.click(screen.getByRole('button'));
    assert.deepEqual(state(), [1, 1]);
    user.click(screen.getByRole('button'));
    assert.deepEqual(state(), [0, 0]);
  });
});

describe('the parts of the settings', () => {
  test('draw a description, an action and a body only when given', () => {
    const base = { icon: Star, title: 'T', description: 'D' };
    assert.deepEqual(
      [
        counts(h(SettingsHeading, { icon: Star, title: 'T' }), '.headingDesc'),
        counts(h(SettingsHeading, base), '.headingDesc'),
        counts(h(SettingsCard, base), '.cardBody'),
        counts(h(SettingsCard, { ...base, children: 'B' }), '.cardBody'),
        counts(
          h(SettingsBlock, { title: 'T', children: 'B' }),
          '.blockAction',
          '.blockDesc'
        ),
        counts(
          h(SettingsBlock, {
            title: 'T',
            children: 'B',
            action: 'A',
            description: 'D'
          }),
          '.blockAction',
          '.blockDesc'
        )
      ],
      [[0], [1], [0], [1], [0, 0], [1, 1]]
    );
  });

  test('the storage list adds up and clears only what holds data', () => {
    const cleared: string[] = [];
    render(
      h(StorageUsage, {
        usage: [
          { id: 'a', label: 'History', keys: ['h'], bytes: 1024 },
          { id: 'b', label: 'Themes', keys: ['t'], bytes: 0 },
          { id: 'c', label: 'Other', keys: [], bytes: 2048 }
        ],
        onClear: ({ id }) => void cleared.push(id)
      })
    );
    assert.equal(document.querySelector('.total')!.textContent, '3.0 KB');
    const buttons = screen.getAllByRole('button', { name: 'Clear' });
    assert.deepEqual(
      buttons.map(({ disabled }) => disabled),
      [false, true]
    );
    user.click(buttons[0]!);
    assert.deepEqual(cleared, ['a']);
    cleanup();
    render(
      h(StorageUsage, {
        usage: [
          { id: 'a', label: 'History', keys: ['h'], bytes: 1000 },
          { id: 'b', label: 'Themes', keys: ['t'], bytes: 23 }
        ],
        onClear: () => {}
      })
    );
    assert.equal(document.querySelector('.total')!.textContent, '1023 B');
  });

  test('the overview shows the protection and the last sign-in', () => {
    const show = (status: 'enabled' | 'disabled', lastSignInAt?: string) => {
      render(h(SecurityOverview, { status, lastSignInAt }));
      const found = [
        count('.iconActive'),
        document.querySelector('.valueTruncated')!.textContent
      ];
      cleanup();
      return found;
    };
    assert.deepEqual(show('disabled'), [0, 'Unknown']);
    assert.deepEqual(show('enabled', 'not a date'), [1, 'Unknown']);
    const iso = '2026-12-24T10:05:00.000Z';
    assert.deepEqual(show('enabled', iso), [
      1,
      new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    ]);
  });
});

describe('the parts of the export page', () => {
  test('files stand below their folder', () => {
    const show = (folderName: string | null) => {
      render(h(OutputSummary, { folderName, files: ['a.png', 'b.svg'] }));
      const found = [
        [...document.querySelectorAll('.outputName')].map((name) =>
          name.getAttribute('title')
        ),
        count('.outputListNested')
      ];
      cleanup();
      return found;
    };
    assert.deepEqual(show(null), [['a.png', 'b.svg'], 0]);
    assert.deepEqual(show('boards'), [['boards/', 'a.png', 'b.svg'], 1]);
  });

  test('an archive is offered beside the plain download', () => {
    const asked: boolean[] = [];
    const show = (zipName: string | null) => {
      render(
        h(DownloadActions, {
          label: 'Download',
          zipName,
          onExport: (asZip) => void asked.push(asZip)
        })
      );
      for (const button of screen.getAllByRole('button')) user.click(button);
      const found = [
        count('.downloadsSplit'),
        [...document.querySelectorAll('svg')].map((icon) =>
          icon.getAttribute('stroke-width')
        )
      ];
      cleanup();
      return found;
    };
    assert.deepEqual(show(null), [0, ['2.25']]);
    assert.deepEqual(show('boards.zip'), [1, ['2.25', '2.25']]);
    assert.deepEqual(asked, [false, false, true]);
  });
});

test('the waiting history shows eight empty cards', () => {
  assert.deepEqual(
    counts(
      h(FENHistorySkeleton, null),
      '[aria-busy="true"]',
      '.skeletonCard',
      '.skeletonBar'
    ),
    [1, 8, 48]
  );
});
