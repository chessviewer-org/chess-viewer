import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Loader2 } from '@/assets/icons';
import { Eye, EyeOff } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/views/auth/styles/auth-forms.module.scss';

interface FieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error: string;
}

const errorProps = (id: string, error: string) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-error` : undefined
});

function useFieldError(error: string) {
  const ref = useRef<HTMLInputElement>(null);
  const [edited, setEdited] = useState(false);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const reset = () => setEdited(false);
    form.addEventListener('submit', reset);
    return () => form.removeEventListener('submit', reset);
  }, []);
  return {
    ref,
    shown: edited ? '' : error,
    markEdited: () => setEdited(true)
  };
}

interface FieldErrorProps {
  id: string;
  error: string;
}

function FieldError({ id, error }: FieldErrorProps) {
  return error ? (
    <p id={`${id}-error`} className={styles.fieldError}>
      {error}
    </p>
  ) : null;
}

export function EmailField({ id, value, onChange, error }: FieldProps) {
  const { ref, shown, markEdited } = useFieldError(error);
  return (
    <div>
      <label htmlFor={id} className={`form-label ${styles.label}`}>
        {t('Email')}
      </label>
      <input
        id={id}
        name="email"
        type="email"
        autoComplete="email"
        className={styles.field}
        ref={ref}
        value={value}
        onChange={(e) => {
          markEdited();
          onChange(e.target.value);
        }}
        {...errorProps(id, shown)}
      />
      <FieldError id={id} error={shown} />
    </div>
  );
}

interface PasswordFieldProps extends FieldProps {
  label?: string;
  name?: string;
  autoComplete: 'current-password' | 'new-password';
  toggleNoun?: string;
  children?: ReactNode;
}

export function PasswordField({
  id,
  label = t('Password'),
  name = t('password'),
  autoComplete,
  value,
  onChange,
  error,
  toggleNoun = t('password'),
  children
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const { ref, shown, markEdited } = useFieldError(error);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor={id} className={`form-label ${styles.label}`}>
        {label}
      </label>
      <div className={styles.passwordWrap}>
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          className={styles.field}
          ref={ref}
          value={value}
          onChange={(e) => {
            markEdited();
            onChange(e.target.value);
          }}
          {...errorProps(id, shown)}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className={styles.visibilityToggle}
          aria-label={
            visible
              ? t('Hide {field}', { field: toggleNoun })
              : t('Show {field}', { field: toggleNoun })
          }
        >
          <Icon className={styles.visibilityIcon} aria-hidden="true" />
        </button>
      </div>
      {children}
      <FieldError id={id} error={shown} />
    </div>
  );
}

interface SubmitButtonProps {
  pending: boolean;
  label: string;
  pendingLabel: string;
}

export function SubmitButton({
  pending,
  label,
  pendingLabel
}: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} className={styles.submitButton}>
      {pending && (
        <Loader2
          className={`${styles.spinner} animate-spin`}
          aria-hidden="true"
        />
      )}
      {pending ? pendingLabel : label}
    </button>
  );
}
