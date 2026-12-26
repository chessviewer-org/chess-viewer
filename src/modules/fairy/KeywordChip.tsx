import { useEffect, useRef } from 'react';

import { X } from '@/assets/icons';
import { t } from '@/lib/language/translate';

import styles from './styles/keyword-editor.module.scss';

interface ChipItem {
  keyword: string | null | undefined;
  text: string;
}

interface Props {
  item: ChipItem;
  syntax: string | undefined;
  editing: string | null;
  onEditChange: (text: string) => void;
  onStartEdit: () => void;
  onCommit: () => void;
  onCommitAndFocusCombo: () => void;
  onCancelEdit: () => void;
  onRemove: () => void;
}

interface ChipInputProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onLeave: () => void;
  onAccept: () => void;
  onCancel: () => void;
}

function ChipInput({
  label,
  value,
  onChange,
  onLeave,
  onAccept,
  onCancel
}: ChipInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isClosing = useRef(false);
  useEffect(() => inputRef.current?.focus(), []);

  return (
    <input
      ref={inputRef}
      className={styles.chipInput}
      value={value}
      size={Math.max(6, value.length + 1)}
      spellCheck="false"
      aria-label={label}
      onChange={(event) => onChange(event.currentTarget.value)}
      onBlur={() => {
        if (!isClosing.current) onLeave();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        isClosing.current = true;
        if (event.key === 'Escape') onCancel();
        else {
          event.preventDefault();
          onAccept();
        }
      }}
    />
  );
}

export function KeywordChip({
  item,
  syntax,
  editing,
  onEditChange,
  onStartEdit,
  onCommit,
  onCommitAndFocusCombo,
  onCancelEdit,
  onRemove
}: Props) {
  if (editing !== null)
    return (
      <li className={styles.chip} data-editing="">
        <ChipInput
          label={t('Parameters for {name}', {
            name: item.keyword ?? item.text
          })}
          value={editing}
          onChange={onEditChange}
          onLeave={onCommit}
          onAccept={onCommitAndFocusCombo}
          onCancel={onCancelEdit}
        />
      </li>
    );

  return (
    <li className={styles.chip} data-invalid={!item.keyword || undefined}>
      <button
        type="button"
        className={styles.chipText}
        title={syntax || t('Edit parameters')}
        onClick={onStartEdit}
      >
        {item.text}
      </button>
      <button
        type="button"
        className={styles.chipRemove}
        aria-label={t('Remove {name}', { name: item.text })}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </button>
    </li>
  );
}
