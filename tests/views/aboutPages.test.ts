import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, before, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { aboutText } from '@/views/about/aboutText';
import { MonthList } from '@/views/about/components/ChangelogEntries';
import { ChangelogSection } from '@/views/about/components/ChangelogSection';
import { DonateSection } from '@/views/about/components/DonateSection';
import { YearPager } from '@/views/about/components/YearPager';
import { CRYPTO_WALLETS } from '@/views/about/utils/aboutConstants';
import type { ChangelogYear } from '@/views/about/utils/parseChangelog';

import { actAsync, actSync } from '@tests/support/dom';
import {
  cleanup,
  clipboard,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

before(() => aboutText.load());
afterEach(cleanup);

const button = (name: string) => screen.getByRole('button', { name });
const entry = { scope: null, hash: null, commitUrl: null, issueNumber: null };

describe('the changelog', () => {
  test('counts every change and turns only through real years', () => {
    render(h(ChangelogSection, null));
    const raw = readFileSync('CHANGELOG.md', 'utf8');
    const count = Number(
      /— (\d+) changes so far/.exec(document.body.textContent)![1]
    );
    assert.equal(count, raw.match(/^[*-] /gm)!.length);
    const years = () =>
      screen
        .getAllByRole('button')
        .filter((item) => /^\d{4}$/.test(item.textContent));
    const current = () =>
      years().findIndex((item) => item.getAttribute('aria-current') === 'page');
    assert.ok(years().length > 1);
    assert.equal(current(), 0);
    assert.equal(button('Newer').disabled, true);
    for (let page = 1; page < years().length; page++) {
      user.click(button('Older'));
      assert.equal(current(), page);
    }
    assert.equal(button('Older').disabled, true);
    user.click(button('Newer'));
    assert.equal(current(), years().length - 2);
  });

  test('shows code, stress and links only where they are written', () => {
    const year = {
      year: '2026',
      months: [
        {
          date: new Date(2026, 4),
          note: 'A _big_ month',
          groups: [
            {
              category: 'Bug Fixes',
              entries: [
                { ...entry, text: 'fix `a_b` and _that_' },
                {
                  ...entry,
                  scope: 'ui',
                  text: 'plain',
                  hash: 'abc',
                  commitUrl: 'https://x.test/c',
                  issueNumber: '7',
                  issueUrl: 'https://x.test/i'
                },
                { ...entry, text: 'loose', hash: 'def' }
              ]
            }
          ]
        }
      ]
    } as unknown as ChangelogYear;
    render(h(MonthList, { year }));
    assert.equal(document.querySelector('code')!.textContent, 'a_b');
    assert.deepEqual(
      [...document.querySelectorAll('em')].map((node) => node.textContent),
      ['big', 'that']
    );
    const rows = [...document.querySelectorAll('ul li')];
    assert.deepEqual(
      rows.map((row) => row.textContent),
      ['fix a_b and that', 'ui:plain #abc (closes #7)', 'loose']
    );
    assert.deepEqual(
      [...document.querySelectorAll('a')].map((link) =>
        link.getAttribute('href')
      ),
      ['https://x.test/c', 'https://x.test/i']
    );
  });

  test('marks the shown year', () => {
    const picked: number[] = [];
    render(
      h(YearPager, {
        years: ['2026', '2025'].map((year) => ({
          year,
          months: []
        })) as unknown as ChangelogYear[],
        index: 1,
        onChange: (index) => void picked.push(index)
      })
    );
    assert.equal(button('2025').classList.contains('yearButtonActive'), true);
    assert.equal(button('2026').classList.contains('yearButtonActive'), false);
    user.click(button('2026'));
    user.click(button('Newer'));
    assert.deepEqual(picked, [0, 0]);
  });
});

describe('the donation addresses', () => {
  const [first, second] = CRYPTO_WALLETS;
  const copied = () =>
    CRYPTO_WALLETS.filter(({ label }) =>
      screen.queryByRole('button', { name: `${label} wallet address copied` })
    ).map(({ label }) => label);
  const copy = (label: string) =>
    actAsync(async () => {
      user.click(button(`Copy ${label} wallet address to clipboard`));
      for (let turn = 0; turn < 5; turn++) await Promise.resolve();
    });

  test('are copied exactly and confirmed for two seconds', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    render(h(DonateSection, null));
    const tick = (ms: number) => actSync(() => t.mock.timers.tick(ms));
    await copy(first.label);
    assert.equal(clipboard.text, first.address);
    assert.deepEqual(copied(), [first.label]);
    tick(1500);
    await copy(second.label);
    assert.equal(clipboard.text, second.address);
    assert.deepEqual(copied(), [second.label]);
    tick(1999);
    assert.deepEqual(copied(), [second.label]);
    tick(1);
    assert.deepEqual(copied(), []);
  });

  test('are not confirmed when the browser refuses', async (t) => {
    t.mock.method(navigator.clipboard, 'writeText', () =>
      Promise.reject(new Error('denied'))
    );
    render(h(DonateSection, null));
    await copy(first.label);
    assert.deepEqual(copied(), []);
    assert.match(
      screen.getByRole('alert').textContent,
      /Could not copy address/
    );
  });
});
