import { Fragment, type ReactNode } from 'react';

import styles from '@/pages/AboutPage/styles/changelog.module.scss';
import type {
  ChangelogCategory,
  ChangelogEntry,
  ChangelogYear
} from '@/pages/AboutPage/utils/parseChangelog';

const CATEGORY_LABELS: Record<ChangelogCategory, string> = {
  Features: 'Features',
  'Bug Fixes': 'Bug fixes',
  'Performance Improvements': 'Performance',
  Reverts: 'Reverts'
};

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

function EntryRow({ entry }: { entry: ChangelogEntry }) {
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
            (closes{' '}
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

export function MonthList({ year }: { year: ChangelogYear }) {
  return (
    <ol>
      {year.months.map((month) => (
        <li key={month.title} className={styles.month}>
          <h3 className={styles.monthTitle}>{month.title}</h3>
          <hr className={styles.monthRule} />

          {month.note && (
            <p className={styles.summary}>{renderInlineMarkdown(month.note)}</p>
          )}

          {month.groups.map((group) => (
            <div key={group.category} className={styles.group}>
              <h4 className={styles.groupTitle}>
                {CATEGORY_LABELS[group.category]}
              </h4>
              <ul>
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
