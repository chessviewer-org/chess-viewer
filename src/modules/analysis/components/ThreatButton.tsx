import { Target } from '@/assets/icons/pageIcons';
import styles from '@/modules/analysis/styles/analysis.module.scss';

interface Props {
  label: string;
  title?: string;
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function ThreatButton({
  label,
  title = label,
  pressed,
  disabled,
  onClick
}: Props) {
  return (
    <button
      type="button"
      className={`${styles.iconButton} ${styles.threatButton}`}
      disabled={disabled}
      aria-label={label}
      title={title}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <Target className={styles.controlIcon} />
    </button>
  );
}
