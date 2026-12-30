import type { LucideIcon } from '@/assets/icons';
import styles from '@/views/settings/styles/data-row.module.scss';

type DataRowVariant = 'primary' | 'neutral' | 'danger';

const ROW_BUTTON_CLASSES: Record<DataRowVariant, string> = {
  primary: styles.buttonPrimary,
  neutral: styles.buttonNeutral,
  danger: styles.buttonDanger
};

const ROW_ICON_CLASSES: Record<DataRowVariant, string> = {
  primary: styles.iconPrimary,
  neutral: styles.iconNeutral,
  danger: styles.iconDanger
};

interface DataRowProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  variant: DataRowVariant;
}

export function DataRow({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  variant
}: DataRowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.info}>
        <div className={`${styles.icon} ${ROW_ICON_CLASSES[variant]}`}>
          <Icon className={styles.glyph} aria-hidden="true" />
        </div>
        <div className={styles.text}>
          <h4 className={styles.title}>{title}</h4>
          <p className={styles.description}>{description}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onAction}
        className={`${styles.button} ${ROW_BUTTON_CLASSES[variant]}`}
      >
        {actionLabel}
      </button>
    </div>
  );
}
