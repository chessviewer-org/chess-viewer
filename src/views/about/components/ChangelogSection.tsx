import { useState } from 'react';

import { History } from '@/assets/icons';
import { REPO_URL } from '@/config/projectLinks';
import { pageIndex, useViewState } from '@/lib/hooks/useViewState';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';
import { REPO_CHANGELOG_URL } from '@/views/about/utils/aboutConstants';
import {
  type ChangelogYear,
  parseChangelog
} from '@/views/about/utils/parseChangelog';

import { MonthList } from './ChangelogEntries';
import { SectionIntro } from './SectionIntro';
import { YearPager } from './YearPager';

import changelogRaw from '/CHANGELOG.md?raw';

const REPO_COMMITS_URL = `${REPO_URL}/commits`;

function totalEntriesInYear(year: ChangelogYear): number {
  return year.months.reduce(
    (n, m) => n + m.groups.reduce((gn, g) => gn + g.entries.length, 0),
    0
  );
}

export function ChangelogSection() {
  const text = aboutText.read();
  const [years] = useState<ChangelogYear[]>(() => parseChangelog(changelogRaw));
  const [shownPage, setShownPage] = useViewState(
    'cv_changelog_page',
    0,
    pageIndex
  );

  const totalEntries = years.reduce((n, y) => n + totalEntriesInYear(y), 0);
  const page = years[shownPage] ?? years[0];

  return (
    <div className={styles.section}>
      <SectionIntro
        icon={History}
        title={text.page.tabs.changelog}
        lead={text.changelog.lead}
        values={{
          changelog: REPO_CHANGELOG_URL,
          commits: REPO_COMMITS_URL,
          count: totalEntries
        }}
      />

      {page && (
        <>
          <MonthList year={page} />
          <YearPager years={years} index={shownPage} onChange={setShownPage} />
        </>
      )}
    </div>
  );
}
