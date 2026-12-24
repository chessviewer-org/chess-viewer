import { useState } from 'react';

import { History } from '@/assets/icons';
import { REPO_URL } from '@/config/projectLinks';
import { Lead, SectionHeading } from '@/ui/layout/Sidebar/SectionParts';
import styles from '@/views/about/styles/about.module.scss';
import { REPO_CHANGELOG_URL } from '@/views/about/utils/aboutConstants';
import {
  type ChangelogYear,
  parseChangelog
} from '@/views/about/utils/parseChangelog';

import { MonthList } from './ChangelogEntries';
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
  const [years] = useState<ChangelogYear[]>(() => parseChangelog(changelogRaw));
  const [pageIndex, setPageIndex] = useState(0);

  const totalEntries = years.reduce((n, y) => n + totalEntriesInYear(y), 0);
  const page = years[pageIndex];

  return (
    <div className={styles.section}>
      <div className={styles.intro}>
        <SectionHeading icon={History} title="Changelog" />
        <Lead>
          Every notable change to ChessViewer, grouped by month, taken directly
          from{' '}
          <a
            href={REPO_CHANGELOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.strongLink}
          >
            CHANGELOG.md
          </a>{' '}
          — {totalEntries} changes so far. There are no version tags; every
          complete month is a rolling release. Browse every{' '}
          <a
            href={REPO_COMMITS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.strongLink}
          >
            commit on GitHub
          </a>
          .
        </Lead>
      </div>

      {page && (
        <>
          <MonthList year={page} />
          <YearPager years={years} index={pageIndex} onChange={setPageIndex} />
        </>
      )}
    </div>
  );
}
