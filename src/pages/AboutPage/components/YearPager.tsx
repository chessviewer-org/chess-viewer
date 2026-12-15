import { ChevronLeft, ChevronRight } from '@/assets/icons';
import styles from '@/pages/AboutPage/styles/changelog.module.scss';
import type { ChangelogYear } from '@/pages/AboutPage/utils/parseChangelog';

interface Props {
  years: ChangelogYear[];
  index: number;
  onChange: (index: number) => void;
}

const NAV_BUTTON = `${styles.navButton} focus-ring`;

export function YearPager({ years, index, onChange }: Props) {
  return (
    <nav aria-label="Changelog years" className={styles.pager}>
      <button
        type="button"
        onClick={() => onChange(index - 1)}
        disabled={index === 0}
        className={NAV_BUTTON}
      >
        <ChevronLeft className={styles.navIcon} aria-hidden="true" />
        <span className={styles.navLabel}>Newer</span>
      </button>

      <div className={styles.pages}>
        {years.map((y, i) => (
          <button
            key={y.year}
            type="button"
            onClick={() => onChange(i)}
            aria-current={i === index ? 'page' : undefined}
            className={`${styles.yearButton} focus-ring ${
              i === index ? styles.yearButtonActive : styles.yearButtonIdle
            }`}
          >
            {y.year}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onChange(index + 1)}
        disabled={index === years.length - 1}
        className={NAV_BUTTON}
      >
        <span className={styles.navLabel}>Older</span>
        <ChevronRight className={styles.navIcon} aria-hidden="true" />
      </button>
    </nav>
  );
}
