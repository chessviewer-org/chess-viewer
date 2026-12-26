import { memo } from 'react';

import { t } from '@/lib/language/translate';
import { Field } from '@/ui/form/Fields';

import fieldStyles from './styles/inputs.module.scss';

interface MarkFieldProps {
  label: string;
  value: string;
  color: string;
  placeholder: string;
  error?: string | null | undefined;
  onChange: (value: string) => void;
  onColorChange: (color: string) => void;
}

export const MarkField = memo(function MarkField({
  label,
  value,
  color,
  placeholder,
  error,
  onChange,
  onColorChange
}: MarkFieldProps) {
  return (
    <Field label={label} error={error}>
      {(id, describedBy) => (
        <div
          className={fieldStyles.markField}
          data-invalid={Boolean(error) || undefined}
        >
          <input
            id={id}
            type="text"
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            value={value}
            maxLength={500}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck="false"
            onChange={(event) => onChange(event.target.value)}
            className={fieldStyles.markInput}
          />
          <input
            type="color"
            value={color}
            aria-label={t('{label} colour', { label })}
            onChange={(event) => onColorChange(event.target.value)}
            className={fieldStyles.colorInput}
          />
        </div>
      )}
    </Field>
  );
});
