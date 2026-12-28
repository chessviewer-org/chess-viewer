import assert from 'node:assert/strict';
import { afterEach, before, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { Check, Copy } from '@/assets/icons';
import { createPosition } from '@/modules/latex/project/positions';
import { aboutText } from '@/views/about/aboutText';
import { MonthList } from '@/views/about/components/ChangelogEntries';
import { DonateSection } from '@/views/about/components/DonateSection';
import { CRYPTO_WALLETS } from '@/views/about/utils/aboutConstants';
import type { ChangelogYear } from '@/views/about/utils/parseChangelog';
import { FENHistoryGridItem } from '@/views/history/components/FENHistoryGridItem';
import { NotesSection } from '@/views/latex/components/DiagramEditor/NotesSection';
import { EmailCard } from '@/views/settings/components/account/EmailCard';
import { IdentityHeader } from '@/views/settings/components/account/IdentityHeader';

import { settle } from '@tests/support/appHarness';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

before(() => aboutText.load());
afterEach(cleanup);

const noop = () => {};
const button = (name: string) => screen.getByRole('button', { name });

test('the changelog leaves an unfinished mark as it is written', () => {
  const note = (text: string) => {
    render(
      h(MonthList, {
        year: {
          year: '2026',
          months: [{ date: new Date(2026, 4), note: text, groups: [] }]
        } as unknown as ChangelogYear
      })
    );
    const shown = [
      document.querySelector('p')!.textContent,
      document.querySelectorAll('code, em').length
    ];
    cleanup();
    return shown;
  };
  assert.deepEqual(note('`open here'), ['`open here', 0]);
  assert.deepEqual(note('closed here`'), ['closed here`', 0]);
  assert.deepEqual(note('_open here'), ['_open here', 0]);
  assert.deepEqual(note('closed here_'), ['closed here_', 0]);
  assert.deepEqual(note('`a` and _b_'), ['a and b', 2]);
});

test('only the copied wallet shows a check', async () => {
  const shape = (Icon: typeof Check) => {
    const { container, unmount } = render(h(Icon, null));
    const markup = container.querySelector('svg')!.innerHTML;
    unmount();
    return markup;
  };
  const [check, copy] = [shape(Check), shape(Copy)];
  render(h(DonateSection, null));
  const icons = () =>
    [...document.querySelectorAll('.wallet svg')].map((icon) => icon.innerHTML);
  assert.deepEqual(
    icons(),
    CRYPTO_WALLETS.map(() => copy)
  );
  user.click(
    button(`Copy ${CRYPTO_WALLETS[0].label} wallet address to clipboard`)
  );
  await settle();
  assert.deepEqual(
    icons(),
    CRYPTO_WALLETS.map((_, index) => (index === 0 ? check : copy))
  );
});

test('a history card is marked while it is selected', () => {
  const marked = (selected: boolean) => {
    render(
      h(FENHistoryGridItem, {
        entry: {
          id: 5,
          fen: '8/8/8/8/8/8/8/K6k w - - 0 1',
          createdAt: 1,
          lastActiveAt: 1,
          source: 'manual',
          isFavorite: false
        },
        selected,
        activeTab: 'active',
        lightSquare: '#ffffff',
        darkSquare: '#000000',
        pieceImages: {},
        piecesLoading: false,
        formatDate: String,
        formatTime: String,
        handleReactivate: noop,
        handleDelete: noop,
        handleLoad: noop,
        handleToggleFavorite: noop,
        handleSelect: noop,
        handleEdit: noop
      })
    );
    const mark = document.querySelector('.card')!.getAttribute('data-selected');
    cleanup();
    return mark;
  };
  assert.deepEqual([marked(true), marked(false)], ['true', null]);
});

test('the caption of a game and of a diagram suggest different texts', () => {
  const caption = (isGame: boolean, isDiagram: boolean) => {
    render(
      h(NotesSection, {
        position: createPosition('8/8/8/8/8/8/8/K6k w - - 0 1'),
        open: true,
        isDiagram,
        isGame,
        solutionsPrinted: true,
        patch: noop
      })
    );
    const field = document.querySelector('input')!;
    const label = document.querySelector('label')!.textContent;
    const hint = field.getAttribute('placeholder');
    cleanup();
    return [label, hint];
  };
  assert.deepEqual(caption(true, true), [
    'Caption under the board',
    'after 23...Qxd4'
  ]);
  assert.deepEqual(caption(false, false), ['Caption', 'Initial position']);
  assert.equal(caption(false, true)[0], 'Remark');
});

describe('the account fields', () => {
  test('stop at the length the server takes', () => {
    render(h(EmailCard, { currentEmail: 'a@b.test', showAlert: noop }));
    assert.equal(
      screen.getByLabelText('Email Address').getAttribute('maxlength'),
      '320'
    );
  });

  test('the name is ready to type and follows a change from elsewhere', () => {
    const header = (displayName: string) =>
      h(IdentityHeader, {
        displayName,
        email: null,
        loading: false,
        onSaveName: () => Promise.resolve(),
        isAuthenticated: true
      });
    const { rerender } = render(header('Ada'));
    user.click(button('Edit display name'));
    const field = screen.getByLabelText('Display name');
    assert.equal(field.getAttribute('maxlength'), '60');
    assert.equal(document.activeElement === (field as unknown), true);
    user.type(field, 'Half');
    rerender(header('Bea'));
    assert.equal(field.value, 'Bea');
    user.type(field, 'Cleo');
    user.click(button('Cancel editing display name'));
    user.click(button('Edit display name'));
    assert.equal(screen.getByLabelText('Display name').value, 'Bea');
  });
});
