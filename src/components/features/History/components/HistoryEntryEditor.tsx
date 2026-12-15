import { memo } from 'react';

import { Pencil } from '@/assets/icons';
import { ModalShell } from '@/shared/ui/Modal/ModalShell';

import { ConflictList } from './ConflictList';
import { EditorForm } from './EntryEditorForm';
import type { HistoryEntryEditorProps } from './entryEditorTypes';

export const HistoryEntryEditor = memo(function HistoryEntryEditor({
  entry,
  knownTags,
  onClose,
  onSave,
  onResolveConflict
}: HistoryEntryEditorProps) {
  return (
    <ModalShell
      isOpen={entry !== null}
      onClose={onClose}
      title="Edit position details"
      icon={Pencil}
    >
      {entry && <ConflictList entry={entry} onResolve={onResolveConflict} />}
      {entry && (
        <EditorForm
          key={`${entry.id}-${entry.updatedAt ?? 0}`}
          entry={entry}
          knownTags={knownTags}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </ModalShell>
  );
});
