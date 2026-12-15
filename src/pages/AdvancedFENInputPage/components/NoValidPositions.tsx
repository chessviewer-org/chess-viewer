import { Eye } from '@/assets/icons';
import styles from '@/pages/AdvancedFENInputPage/styles/no-valid-positions.module.scss';

interface NoValidPositionsProps {
  onGoToPositions: () => void;
}

export function NoValidPositions({ onGoToPositions }: NoValidPositionsProps) {
  return (
    <div className={styles['empty']}>
      <div className={styles['iconBadge']}>
        <Eye className={styles['icon']} aria-hidden="true" />
      </div>
      <p className={styles['title']}>No valid positions to preview</p>
      <p className={styles['hint']}>
        Add valid FEN positions in the Positions tab
      </p>
      <button
        type="button"
        onClick={onGoToPositions}
        className={styles['action']}
      >
        Go to Positions
      </button>
    </div>
  );
}
