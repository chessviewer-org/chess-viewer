import { memo } from 'react';

import { Field } from '@/shared/ui/form/Fields';

import styles from './styles/inputs.module.scss';

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}

export const RangeField = memo(function RangeField({
  label,
  value,
  min,
  max,
  unit,
  onChange
}: RangeFieldProps) {
  return (
    <Field label={`${label} · ${value} ${unit}`}>
      {(id) => (
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className={styles.range}
        />
      )}
    </Field>
  );
});
