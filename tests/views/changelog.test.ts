import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { parseChangelog } from '@/views/about/utils/parseChangelog';

import '@tests/support/pageFixtures';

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
