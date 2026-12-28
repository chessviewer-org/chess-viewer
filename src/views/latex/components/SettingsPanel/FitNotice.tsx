import { t } from '@/lib/language/translate';
import type { StudioSettings } from '@/modules/latex/project/projectModel';
import type { estimateFit } from '@/views/latex/utils/layoutFit';

import styles from './styles/settings-panel.module.scss';

interface Props {
  fit: ReturnType<typeof estimateFit>;
  mode: StudioSettings['mode'];
  onUseColumns: (columns: number) => void;
}

export function FitNotice({ fit, mode, onUseColumns }: Props) {
  const sizes = {
    board: Math.round(fit.boardMm),
    column: Math.round(fit.cellMm)
  };
  const basis =
    mode === 'snippet' ? ` ${t('Widths are for a standard article.')}` : '';
  return fit.fits ? (
    <p role="status" className={styles.fitStatus}>
      {t(
        'Fits: each board is about {board} mm in a {column} mm column.',
        sizes
      )}
      {basis}
    </p>
  ) : (
    <div role="alert" className={styles.fitWarning}>
      <p>
        {t(
          'Boards are about {board} mm wide but each column is only {column} mm, so they will overlap.',
          sizes
        )}
        {basis}{' '}
        {fit.maxColumns > 0
          ? t('{count} per row fits.', { count: fit.maxColumns })
          : t('Choose a smaller board size or smaller margins.')}
      </p>
      {fit.maxColumns > 0 && (
        <button
          type="button"
          onClick={() => onUseColumns(fit.maxColumns)}
          className={styles.fitAction}
        >
          {t('Use {count} per row', { count: fit.maxColumns })}
        </button>
      )}
    </div>
  );
}
