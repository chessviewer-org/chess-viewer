import { useId } from 'react';

import fieldStyles from './styles/fields.module.scss';
import styles from './styles/segmented.module.scss';

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string; hint?: string }>;
  onChange: (value: T) => void;
  disabled?: boolean;
  hint?: string;
  hideLabel?: boolean;
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
  hint,
  hideLabel
}: SegmentedProps<T>) {
  const id = useId();
  const active = options.find((option) => option.value === value);
  const note = hint ?? active?.hint;
  return (
    <div className={fieldStyles.field}>
      <span id={id} className={hideLabel ? 'sr-only' : fieldStyles.label}>
        {label}
      </span>
      <div role="group" aria-labelledby={id} className={styles.segments}>
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            disabled={disabled}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={styles.segment}
          >
            {option.label}
          </button>
        ))}
      </div>
      {note && <p className={fieldStyles.hint}>{note}</p>}
    </div>
  );
}
