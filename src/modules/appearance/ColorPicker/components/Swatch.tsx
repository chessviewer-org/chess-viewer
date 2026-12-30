import { Check } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/appearance/ColorPicker/styles/swatch.module.scss';

interface SwatchProps {
  light: string;
  dark: string;
  name: string;
  isSelected: boolean;
  onClick: () => void;
}

export function Swatch({
  light,
  dark,
  name,
  isSelected,
  onClick
}: SwatchProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      title={name}
      aria-label={t('Apply {name} theme', { name })}
      className={styles.swatch}
    >
      <span className={styles.half} style={{ backgroundColor: light }} />
      <span className={styles.half} style={{ backgroundColor: dark }} />
      {isSelected && (
        <span className={styles.selected}>
          <Check className={styles.check} aria-hidden />
        </span>
      )}
    </button>
  );
}
