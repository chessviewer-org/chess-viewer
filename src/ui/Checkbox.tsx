import { type ChangeEvent, memo, type ReactNode, useId } from 'react';

import { classNames } from '@/ui/classNames';

import styles from './styles/checkbox.module.scss';

interface CheckboxProps {
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  label: ReactNode;
  className?: string;
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
}

export const Checkbox = memo(function Checkbox({
  checked,
  onChange,
  label,
  className = '',
  id: providedId,
  disabled = false,
  'aria-describedby': describedBy
}: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = providedId || generatedId;
  return (
    <label
      htmlFor={checkboxId}
      className={classNames(
        styles.checkboxLabel,
        disabled && styles.checkboxLabelDisabled,
        className
      )}
    >
      <input
        id={checkboxId}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        aria-describedby={describedBy}
        className={styles.checkboxInput}
      />
      <span className={styles.checkboxText}>{label}</span>
    </label>
  );
});
