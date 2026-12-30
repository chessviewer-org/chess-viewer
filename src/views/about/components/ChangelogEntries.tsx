import { Fragment, type ReactNode } from 'react';

import { tDate } from '@/lib/language/translate';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/changelog.module.scss';
import type {
  ChangelogCategory,
  ChangelogEntry,
  ChangelogYear
} from '@/views/about/utils/parseChangelog';

const CATEGORY_LABELS = {
  Features: 'features',
  'Bug Fixes': 'fixes',
  'Performance Improvements': 'performance',
  Reverts: 'reverts'
} as const satisfies Record<ChangelogCategory, string>;

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|_[^_]+_)/g).filter(Boolean);
  return parts.map((part, i) => {
    const key = `${i}-${part}`;
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={key} className={styles.code}>
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

interface EntryRowProps {
  entry: ChangelogEntry;
}

function EntryRow({ entry }: EntryRowProps) {
  return (
    <li className={styles.entry}>
      <span className={styles.bullet} />
      <span className={styles.entryBody}>
        {entry.scope && <span className={styles.scope}>{entry.scope}:</span>}
        {renderInlineMarkdown(entry.text)}
        {entry.hash && entry.commitUrl && (
          <>
            {' '}
            <a
              href={entry.commitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.commitLink}
            >
              #{entry.hash}
            </a>
          </>
        )}
        {entry.issueNumber && entry.issueUrl && (
          <>
            {' '}
            ({aboutText.read().changelog.closes}{' '}
            <a
              href={entry.issueUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.issueLink}
            >
              #{entry.issueNumber}
            </a>
            )
          </>
        )}
      </span>
    </li>
  );
}

interface MonthListProps {
  year: ChangelogYear;
}

export function MonthList({ year }: MonthListProps) {
  const text = aboutText.read().changelog;
  return (
    <ol>
      {year.months.map((month) => (
        <li key={month.date.getMonth()} className={styles.month}>
          <h3 className={styles.monthTitle}>
            {tDate(month.date, { month: 'long', year: 'numeric' })}
          </h3>
          <hr className={styles.monthRule} />

          {month.note && (
            <p className={styles.summary} lang="en" dir="ltr">
              {renderInlineMarkdown(month.note)}
            </p>
          )}

          {month.groups.map((group) => (
            <div key={group.category} className={styles.group}>
              <h4 className={styles.groupTitle}>
                {text[CATEGORY_LABELS[group.category]]}
              </h4>
              <ul lang="en" dir="ltr">
                {group.entries.map((entry, i) => (
                  <EntryRow key={`${entry.hash ?? i}`} entry={entry} />
                ))}
              </ul>
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}
