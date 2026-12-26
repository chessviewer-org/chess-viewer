import type { Ref } from 'react';

import { Check } from '@/assets/icons';
import { t } from '@/lib/language/translate';

import { KEYWORD_PHRASES, type KeywordNoun } from './keywordPhrases';
import styles from './styles/keyword-editor.module.scss';

interface Props {
  id: string;
  noun: KeywordNoun;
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
        spellCheck="false"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={t(KEYWORD_PHRASES[noun].lines)}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <button
        type="button"
        className={`${styles.tool} ${styles.textTool}`}
        aria-label={t(KEYWORD_PHRASES[noun].done)}
        title={t('Done')}
        onClick={onDone}
      >
        <Check aria-hidden="true" />
      </button>
    </div>
  );
}
