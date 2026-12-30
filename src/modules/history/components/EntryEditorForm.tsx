import { type FormEvent, memo, useState } from 'react';

import { t, tCount } from '@/lib/language/translate';
import {
  describePosition,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeTags
} from '@/modules/history/store/historyMetaCore';
import styles from '@/modules/history/styles/history-entry-editor.module.scss';
import uiStyles from '@/ui/styles/ui.module.scss';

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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave(entry.id, {
      title,
      note,
      tags: normalizeTags([...tags, ...draftTag.split(',')])
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <p className={styles.hint}>
        {t(KIND_LABELS[info.kind])} ·{' '}
        {tCount('{count} piece', '{count} pieces', info.pieces)}
        {info.stipulation ? ` · ${info.stipulation}` : ''}
        {info.author ? ` · ${info.author}` : ''}
      </p>

      <label className={styles.field}>
        <span className={styles.label}>{t('Title')}</span>
        <input
          type="text"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          placeholder={info.title ?? t('Untitled position')}
          onChange={(event) => setTitle(event.target.value)}
          className={uiStyles.inputBase}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>{t('Notes')}</span>
        <textarea
          value={note}
          maxLength={MAX_NOTE_LENGTH}
          rows={5}
          placeholder={t('Ideas, solution lines, tourney, version remarks…')}
          onChange={(event) => setNote(event.target.value)}
          className={`${uiStyles.inputBase} ${styles.notes}`}
        />
      </label>

      <TagEditor
        tags={tags}
        knownTags={knownTags}
        draft={draftTag}
        onDraftChange={setDraftTag}
        onTagsChange={setTags}
      />

      <div className={styles.actions}>
        <button
          type="button"
          onClick={onClose}
          className={uiStyles.btnSecondary}
        >
          {t('Cancel')}
        </button>
        <button type="submit" className={uiStyles.btnPrimary}>
          {t('Save')}
        </button>
      </div>
    </form>
  );
});
