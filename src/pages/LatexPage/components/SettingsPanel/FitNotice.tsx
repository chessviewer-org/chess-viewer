import type { StudioSettings } from '@/pages/LatexPage/utils/latexProject';
import type { estimateFit } from '@/pages/LatexPage/utils/layoutFit';

import styles from './styles/settings-panel.module.scss';

interface Props {
  fit: ReturnType<typeof estimateFit>;
  mode: StudioSettings['mode'];
  onUseColumns: (columns: number) => void;
}

export function FitNotice({ fit, mode, onUseColumns }: Props) {
  return fit.fits ? (
    <p role="status" className={styles.fitStatus}>
      Fits: each board is about {Math.round(fit.boardMm)} mm in a{' '}
      {Math.round(fit.cellMm)} mm column
      {mode === 'snippet' ? ' of a standard article' : ''}.
    </p>
  ) : (
    <div role="alert" className={styles.fitWarning}>
      <p>
        Boards are about {Math.round(fit.boardMm)} mm wide but each column is
        only {Math.round(fit.cellMm)} mm
        {mode === 'snippet' ? ' in a standard article' : ''}, so they will
        overlap.
        {fit.maxColumns > 0
          ? ` ${fit.maxColumns} per row fits.`
          : ' Choose a smaller board size or smaller margins.'}
      </p>
      {fit.maxColumns > 0 && (
        <button
          type="button"
          onClick={() => onUseColumns(fit.maxColumns)}
          className={styles.fitAction}
        >
          Use {fit.maxColumns} per row
        </button>
      )}
    </div>
  );
}
