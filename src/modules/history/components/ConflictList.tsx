import { memo, useState } from 'react';

import styles from '@/modules/history/styles/history-entry-editor.module.scss';

import type {
  EditableEntry,
  HistoryEntryEditorProps
} from './entryEditorTypes';

const CONFLICT_LABELS = {
  composition: 'Position',
  title: 'Title',
  note: 'Notes',
  tags: 'Tags'
} as const;

const VISIBLE_CONFLICTS = 10;

interface ConflictListProps {
  entry: EditableEntry;
  onResolve: HistoryEntryEditorProps['onResolveConflict'];
}

export const ConflictList = memo(function ConflictList({
  entry,
  onResolve
}: ConflictListProps) {
  const [showAll, setShowAll] = useState(false);
  const conflicts = entry.conflicts ?? [];
  if (conflicts.length === 0) return null;
  const visible = showAll ? conflicts : conflicts.slice(0, VISIBLE_CONFLICTS);
  return (
    <section aria-label="Conflicting versions" className={styles['conflict']}>
      <p className={styles['conflictTitle']}>
        This card was changed on two devices at the same time. Nothing was
        discarded: choose which version to keep.
      </p>
      {visible.map((conflict) => (
        <div
          key={`${conflict.field}-${conflict.rev.a}-${conflict.rev.c}`}
          role="group"
          aria-label={`Other ${CONFLICT_LABELS[conflict.field]}`}
          className={styles['conflictVersion']}
        >
          <p className={styles['conflictLabel']}>
            Other {CONFLICT_LABELS[conflict.field]}
          </p>
          <p className={styles['conflictValue']}>
            {Array.isArray(conflict.value)
              ? conflict.value.join(', ') || '(no tags)'
              : conflict.value || '(empty)'}
          </p>
          <div className={styles['chips']}>
            <button
              type="button"
              onClick={() => onResolve(entry.id, conflict, 'use')}
              className={styles['conflictButton']}
            >
              Use this
            </button>
            {conflict.field === 'composition' && (
              <button
                type="button"
                onClick={() => onResolve(entry.id, conflict, 'copy')}
                className={styles['conflictButton']}
              >
                Keep as separate card
              </button>
            )}
            <button
              type="button"
              onClick={() => onResolve(entry.id, conflict, 'dismiss')}
              className={styles['conflictButton']}
            >
              Dismiss
            </button>
          </div>
        </div>
      ))}
      {visible.length < conflicts.length && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className={styles['conflictButton']}
        >
          Show all {conflicts.length} versions
        </button>
      )}
    </section>
  );
});
