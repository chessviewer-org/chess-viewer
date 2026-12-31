import assert from 'node:assert/strict';
import { afterEach, before, beforeEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { Star } from '@/assets/icons';
import { playedGame } from '@/modules/analysis/tree/nodes';
import { HistoryControls } from '@/modules/analysis/tree/view/HistoryControls';
import { PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { FAQItem } from '@/ui/layout/Sidebar/SectionParts';
import { Pagination } from '@/ui/Pagination/Pagination';
import { aboutText } from '@/views/about/aboutText';
import { YearPager } from '@/views/about/components/YearPager';

import { branchedGame } from '@tests/analysis/analysisFixtures';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

let calls: unknown[] = [];
const record = (value: unknown) => void calls.push(value);
const button = (name: string) => screen.getByRole('button', { name });

before(() => aboutText.load());
beforeEach(() => {
  calls = [];
});
afterEach(cleanup);

describe('page buttons', () => {
  test('wrap around both ends and go straight to a page', () => {
    const show = (page: number) =>
      h(Pagination, { page, pageCount: 3, onChange: record });
    const view = render(show(0));
    user.click(button('Previous page'));
    user.click(button('Next page'));
    user.click(button('Page 3 of 3'));
    view.rerender(show(2));
    assert.deepEqual(
      [1, 2, 3].map((page) =>
        button(`Page ${page} of 3`).getAttribute('aria-current')
      ),
      [null, null, 'page']
    );
    user.click(button('Next page'));
    assert.deepEqual(calls, [2, 1, 2, 0]);
    view.rerender(h(Pagination, { page: 0, pageCount: 1, onChange: record }));
    assert.equal(screen.queryByRole('navigation'), null);
  });

  test('years step to the newer and the older one and stop at the ends', () => {
    const years = [2026, 2025, 2024].map((year) => ({ year, months: [] }));
    const show = (index: number) =>
      h(YearPager, { years, index, onChange: record });
    const view = render(show(1));
    user.click(button('Newer'));
    user.click(button('Older'));
    user.click(button('2024'));
    assert.deepEqual(calls, [0, 2, 2]);
    assert.equal(button('2025').getAttribute('aria-current'), 'page');
    view.rerender(show(0));
    assert.equal(button('Newer').disabled, true);
    view.rerender(show(2));
    assert.equal(button('Older').disabled, true);
  });
});

describe('analysis move buttons', () => {
  test('lead to the start, the neighbours and the end of the game', () => {
    const { tree, e4, e5, nf3 } = branchedGame();
    const show = (current: number) =>
      h(HistoryControls, {
        tree: { ...tree, current },
        game: playedGame({ ...tree, current }),
        onSelect: record
      });
    const view = render(show(e5));
    for (const name of [
      'Go to starting position',
      'Previous move',
      'Next move',
      'Go to end of main line'
    ])
      user.click(button(name));
    assert.deepEqual(calls, [0, e4, nf3, nf3]);
    view.rerender(show(0));
    assert.equal(button('Previous move').disabled, true);
    view.rerender(show(nf3));
    assert.equal(button('Next move').disabled, true);
  });
});

describe('side navigation', () => {
  test('a group folds and unfolds, a tab is chosen by click and arrow', () => {
    render(
      h(PageTabs, {
        activeId: 'one',
        onSelect: record,
        ariaLabel: 'Sections',
        groups: [
          {
            id: 'group',
            label: 'Group',
            icon: Star,
            isCollapsible: true,
            items: [
              { id: 'one', label: 'One', icon: Star },
              { id: 'two', label: 'Two', icon: Star }
            ]
          }
        ]
      })
    );
    const header = button('Group');
    const before = header.getAttribute('aria-expanded');
    user.click(header);
    assert.notEqual(header.getAttribute('aria-expanded'), before);
    user.click(header);
    assert.equal(header.getAttribute('aria-expanded'), before);
    const tab = (name: string) =>
      [...document.querySelectorAll('[role="tab"]')].find(
        (entry) => entry.textContent === name
      )!;
    user.click(tab('Two'));
    user.keyDown(tab('One'), 'ArrowDown');
    assert.deepEqual(calls, ['two', 'two']);
  });

  test('a question shows its answer only while it is open', () => {
    render(h(FAQItem, { q: 'Is it free?', a: 'Yes, always.' }));
    const question = button('Is it free?');
    assert.equal(screen.queryByText('Yes, always.'), null);
    user.click(question);
    assert.equal(question.getAttribute('aria-expanded'), 'true');
    assert.notEqual(screen.queryByText('Yes, always.'), null);
    user.click(question);
    assert.equal(screen.queryByText('Yes, always.'), null);
  });
});
