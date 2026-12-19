import type { Ref } from 'react';

import { Check } from '@/assets/icons';

import styles from './styles/keyword-editor.module.scss';

interface Props {
  id: string;
  noun: string;
  value: string;
  rows: number;
  invalid: boolean | undefined;
  describedBy: string | undefined;
  inputRef: Ref<HTMLInputElement | HTMLTextAreaElement> | undefined;
  onChange: (value: string) => void;
  onDone: () => void;
}

export function KeywordTextMode({
  id,
  noun,
  value,
  rows,
  invalid,
  describedBy,
  inputRef,
  onChange,
  onDone
}: Props) {
  return (
    <div className={styles.box} data-invalid={invalid || undefined}>
      <textarea
        id={id}
        ref={inputRef as Ref<HTMLTextAreaElement>}
        className={styles.text}
        value={value}
        rows={rows}
        maxLength={4000}
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={`One ${noun} per line with its parameters`}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <button
        type="button"
        className={`${styles.tool} ${styles.textTool}`}
        aria-label={`Done editing ${noun}s as text`}
        title="Done"
        onClick={onDone}
      >
        <Check aria-hidden="true" />
      </button>
    </div>
  );
}
