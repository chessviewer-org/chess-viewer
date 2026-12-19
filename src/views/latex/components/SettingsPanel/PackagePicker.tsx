import {
  LATEX_PACKAGE_META,
  LATEX_PACKAGES,
  type LatexPackage
} from '@chessviewer-org/chess-viewer';

import { PACKAGE_COPY } from './options';
import styles from './styles/settings-panel.module.scss';

interface Props {
  value: LatexPackage;
  fairyPosition: boolean;
  onChange: (id: LatexPackage) => void;
}

export function PackagePicker({ value, fairyPosition, onChange }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="LaTeX package"
      className={styles.packages}
    >
      {LATEX_PACKAGES.map((id) => {
        const copy = PACKAGE_COPY[id];
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            disabled={fairyPosition && id !== 'diagram'}
            title={
              fairyPosition && id !== 'diagram'
                ? 'Neutral and rotated pieces require diagram.'
                : undefined
            }
            aria-checked={active}
            onClick={() => onChange(id)}
            className={styles.packageOption}
          >
            <span className={styles.packageTitle}>{copy.title}</span>
            <span className={styles.packageName}>
              {LATEX_PACKAGE_META[id].label}
            </span>
            <span className={styles.packageSummary}>{copy.summary}</span>
          </button>
        );
      })}
    </div>
  );
}
