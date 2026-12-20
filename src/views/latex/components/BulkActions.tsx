import { useState } from 'react';
import { createPortal } from 'react-dom';

import { TEXT_LIMIT } from '@/modules/latex/project/projectModel';
import { CustomSelect } from '@/ui/CustomSelect';
import { ModalShell } from '@/ui/Modal/ModalShell';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';
import type { SharedFields } from '@/views/latex/utils/projectEdits';

import styles from './styles/bulk-actions.module.scss';

const FIELDS: Array<{ value: keyof SharedFields; label: string }> = [
  { value: 'author', label: 'Author' },
  { value: 'source', label: 'Source' },
  { value: 'award', label: 'Award' },
  { value: 'stipulation', label: 'Stipulation' },
  { value: 'remark', label: 'Remark' },
  { value: 'event', label: 'Event' },
  { value: 'date', label: 'Date' }
];
interface Props {
  ids: string[];
  room: number;
  canFlip: boolean;
  actions: LatexProjectActions;
  onClear: () => void;
}

export function BulkActions({ ids, room, canFlip, actions, onClear }: Props) {
  const [editing, setEditing] = useState(false);
  const [field, setField] = useState<keyof SharedFields>('author');
  const [value, setValue] = useState('');
  if (ids.length === 0) return null;
  return (
    <div className={styles.root} aria-label="Selected diagram actions">
      <div className={styles.heading}>
        <span role="status">{ids.length} selected</span>
        <button type="button" onClick={onClear}>
          Clear selection
        </button>
      </div>
      <div className={styles.buttons}>
        <button type="button" onClick={() => setEditing(true)}>
          Edit credits
        </button>
        <button
          type="button"
          disabled={ids.length > room}
          onClick={() => actions.editSelected(ids, { type: 'duplicate' })}
        >
          Duplicate selected
        </button>
        <button
          type="button"
          disabled={!canFlip}
          onClick={() => actions.editSelected(ids, { type: 'flip' })}
        >
          Flip selected
        </button>
        <button
          type="button"
          onClick={() => actions.editSelected(ids, { type: 'start' })}
        >
          Move to start
        </button>
        <button
          type="button"
          onClick={() => actions.editSelected(ids, { type: 'end' })}
        >
          Move to end
        </button>
        <button
          type="button"
          onClick={() => {
            actions.editSelected(ids, { type: 'remove' });
            onClear();
          }}
        >
          Delete selected
        </button>
      </div>
      {editing &&
        createPortal(
          <ModalShell
            isOpen
            title={'Edit ' + ids.length + ' selected diagrams'}
            onClose={() => setEditing(false)}
            size="md"
          >
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                actions.editSelected(ids, {
                  type: 'patch',
                  patch: { [field]: value }
                });
                setEditing(false);
              }}
            >
              <CustomSelect
                label="Field"
                value={field}
                options={FIELDS}
                onChange={setField}
              />
              <label className={styles.field}>
                Value
                <input
                  value={value}
                  maxLength={TEXT_LIMIT}
                  onChange={(event) => setValue(event.target.value)}
                />
              </label>
              <p>
                Replaces this field on the selected diagrams. Leave the value
                empty to clear it.
              </p>
              <button type="submit">Apply to selected</button>
            </form>
          </ModalShell>,
          document.body
        )}
    </div>
  );
}
