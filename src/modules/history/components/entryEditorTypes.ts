import type { HistoryConflict, HistoryEntryMeta } from '@/lib/types';
import type { ConflictAction } from '@/modules/history/store/historySnapshot';

export interface EditableEntry extends HistoryEntryMeta {
  id: number;
  fen: string;
}

export interface HistoryEntryEditorProps {
  entry: EditableEntry | null;
  knownTags: string[];
  onClose: () => void;
  onSave: (id: number, meta: HistoryEntryMeta) => void;
  onResolveConflict: (
    id: number,
    conflict: HistoryConflict,
    choice: ConflictAction
  ) => void;
}

export interface EditorFormProps extends Omit<
  HistoryEntryEditorProps,
  'entry' | 'onResolveConflict'
> {
  entry: EditableEntry;
}
