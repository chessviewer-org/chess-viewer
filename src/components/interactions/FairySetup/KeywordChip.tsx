import { useEffect, useRef } from 'react';

import { X } from '@/assets/icons';

import styles from './styles/keyword-editor.module.scss';

export interface ChipItem {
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
  const inputRef = useRef<HTMLInputElement>(null);
  const isEditing = editing !== null;
  useEffect(() => {
    if (isEditing) inputRef.current?.focus();
  }, [isEditing]);

  if (isEditing)
    return (
      <li className={styles.chip} data-editing="">
        <input
          ref={inputRef}
          className={styles.chipInput}
          value={editing}
          size={Math.max(6, editing.length + 1)}
          spellCheck={false}
          aria-label={`Parameters for ${item.keyword ?? item.text}`}
          onChange={(event) => onEditChange(event.currentTarget.value)}
          onBlur={onCommit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onCommitAndFocusCombo();
            } else if (event.key === 'Escape') onCancelEdit();
          }}
        />
      </li>
    );

  return (
    <li className={styles.chip} data-invalid={!item.keyword || undefined}>
      <button
        type="button"
        className={styles.chipText}
        title={syntax || 'Edit parameters'}
        onClick={onStartEdit}
      >
        {item.text}
      </button>
      <button
        type="button"
        className={styles.chipRemove}
        aria-label={`Remove ${item.text}`}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </button>
    </li>
  );
}
