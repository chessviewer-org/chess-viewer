import { memo, type ReactNode, useId } from 'react';

import { classNames } from '@/ui/classNames';

import fieldStyles from './styles/fields.module.scss';

interface FieldProps {
  label: string;
  hint?: string | undefined;
  error?: string | null | undefined;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}

export const Field = memo(function Field({
  label,
  hint,
  error,
  children
}: FieldProps) {
  const id = useId();
  const noteId = hint || error ? `${id}-note` : undefined;
  return (
    <div className={fieldStyles.field}>
      <label htmlFor={id} className={fieldStyles.label}>
        {label}
      </label>
      {children(id, noteId)}
      {error ? (
        <p id={noteId} role="alert" className={fieldStyles.error}>
          {error}
        </p>
      ) : (
        hint && (
          <p id={noteId} className={fieldStyles.hint}>
            {hint}
          </p>
        )
      )}
    </div>
  );
});

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string | undefined;
  error?: string | null | undefined;
  maxLength?: number;
  disabled?: boolean;
  multiline?: boolean;
  rows?: number;
  mono?: boolean;
  inputClassName?: string | undefined;
}

export const TextField = memo(function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  maxLength = 500,
  disabled,
  multiline,
  rows = 3,
  mono,
  inputClassName = ''
}: TextFieldProps) {
  const className = classNames(
    fieldStyles.input,
    mono && fieldStyles.mono,
    inputClassName
  );
  return (
    <Field label={label} hint={hint} error={error}>
      {(id, describedBy) =>
        multiline ? (
          <textarea
            id={id}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            value={value}
            rows={rows}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={placeholder}
            spellCheck="false"
            onChange={(event) => onChange(event.target.value)}
            className={className}
          />
        ) : (
          <input
            id={id}
            type="text"
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            value={value}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck="false"
            onChange={(event) => onChange(event.target.value)}
            className={className}
          />
        )
      }
    </Field>
  );
});
