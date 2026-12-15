import { useState } from 'react';

import { History } from '@/assets/icons';
import { Lead, SectionHeading } from '@/components/layout/Sidebar/SectionParts';
import styles from '@/pages/AboutPage/styles/about.module.scss';
import { REPO_CHANGELOG_URL } from '@/pages/AboutPage/utils/aboutConstants';
import {
  type ChangelogYear,
  parseChangelog
} from '@/pages/AboutPage/utils/parseChangelog';
import { REPO_URL } from '@/shared/constants/projectLinks';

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

  const totalPages = years.length;
  const page = years[pageIndex];

  const goTo = (next: number) =>
    setPageIndex(Math.min(Math.max(next, 0), totalPages - 1));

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
          {totalPages > 1 && (
            <YearPager years={years} index={pageIndex} onChange={goTo} />
          )}
        </>
      )}
    </div>
  );
}
