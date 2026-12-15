import { memo, useState } from 'react';

import styles from '@/components/features/History/styles/history-entry-editor.module.scss';
import uiStyles from '@/shared/styles/ui.module.scss';
import {
  describePosition,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeTags
} from '@/shared/utils/historyMeta';

import type { EditorFormProps } from './entryEditorTypes';
import { TagEditor } from './TagEditor';

const KIND_LABELS = {
  standard: 'Standard chess',
  fairy: 'Fairy chess',
  popeye: 'Popeye problem'
} as const;

export const EditorForm = memo(function EditorForm({
  entry,
  knownTags,
  onClose,
  onSave
}: EditorFormProps) {
  const info = describePosition(entry.fen);
  const [title, setTitle] = useState(entry.title ?? '');
  const [note, setNote] = useState(entry.note ?? '');
  const [tags, setTags] = useState<string[]>(entry.tags ?? []);
  const [draftTag, setDraftTag] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave(entry.id, {
      title,
      note,
      tags: normalizeTags([...tags, ...draftTag.split(',')])
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className={styles['form']}>
      <p className={styles['hint']}>
        {KIND_LABELS[info.kind]} · {info.pieces} pieces
        {info.stipulation ? ` · ${info.stipulation}` : ''}
        {info.author ? ` · ${info.author}` : ''}
      </p>

      <label className={styles['field']}>
        <span className={styles['label']}>Title</span>
        <input
          type="text"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          placeholder={info.title ?? 'Untitled position'}
          onChange={(event) => setTitle(event.target.value)}
          className={uiStyles['inputBase']}
        />
      </label>

      <label className={styles['field']}>
        <span className={styles['label']}>Notes</span>
        <textarea
          value={note}
          maxLength={MAX_NOTE_LENGTH}
          rows={5}
          placeholder="Ideas, solution lines, tourney, version remarks…"
          onChange={(event) => setNote(event.target.value)}
          className={`${uiStyles['inputBase']} ${styles['notes']}`}
        />
      </label>

      <TagEditor
        tags={tags}
        knownTags={knownTags}
        draft={draftTag}
        onDraftChange={setDraftTag}
        onTagsChange={setTags}
      />

      <div className={styles['actions']}>
        <button
          type="button"
          onClick={onClose}
          className={uiStyles['btnSecondary']}
        >
          Cancel
        </button>
        <button type="submit" className={uiStyles['btnPrimary']}>
          Save
        </button>
      </div>
    </form>
  );
});
