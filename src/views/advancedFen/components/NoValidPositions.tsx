import { Eye } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/views/advancedFen/styles/no-valid-positions.module.scss';

interface NoValidPositionsProps {
  onGoToPositions: () => void;
}

export function NoValidPositions({ onGoToPositions }: NoValidPositionsProps) {
  return (
    <div className={styles.empty}>
      <div className={styles.iconBadge}>
        <Eye className={styles.icon} aria-hidden="true" />
      </div>
      <p className={styles.title}>{t('No valid positions to preview')}</p>
      <p className={styles.hint}>
        {t('Add valid FEN positions in the Positions tab')}
      </p>
      <button type="button" onClick={onGoToPositions} className={styles.action}>
        {t('Go to Positions')}
      </button>
    </div>
  );
}
