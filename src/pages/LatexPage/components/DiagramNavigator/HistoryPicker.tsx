import { useMemo, useState } from 'react';

import { History, Plus } from '@/assets/icons';
import { PaperBoard } from '@/pages/LatexPage/components/PaperBoard';
import {
  boardPreviewPosition,
  createPosition,
  type StudioSettings
} from '@/pages/LatexPage/utils/latexProject';
import type { ActiveHistoryEntry } from '@/shared/types';
import { ModalShell } from '@/shared/ui/Modal/ModalShell';

import styles from './styles/import-dialogs.module.scss';

const SEEN = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short'
});

interface Props {
  entries: readonly ActiveHistoryEntry[];
  room: number;
  settings: StudioSettings;
  onAdd: (fens: string[]) => void;
  onClose: () => void;
}

export function HistoryPicker({
  entries,
  room,
  settings,
  onAdd,
  onClose
}: Props) {
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const usable = useMemo(
    () =>
      entries.map((entry) => ({
        entry,
        board: boardPreviewPosition(createPosition(entry.fen))
      })),
    [entries]
  );

  const toggle = (id: number) =>
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size < room) next.add(id);
      return next;
    });

  const add = () => {
    onAdd(
      usable
        .filter(({ entry }) => chosen.has(entry.id))
        .map(({ entry }) => entry.fen)
    );
    onClose();
  };

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      title="Add from history"
      icon={History}
    >
      {usable.length ? (
        <ul
          className={styles.historyList}
          aria-label="Positions in your history"
        >
          {usable.map(({ entry, board }) => {
            const checked = chosen.has(entry.id);
            return (
              <li key={entry.id}>
                <label
                  className={styles.historyRow}
                  data-checked={checked || undefined}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && chosen.size >= room}
                    onChange={() => toggle(entry.id)}
                  />
                  <PaperBoard
                    {...board}
                    latexPackage={settings.latexPackage}
                    showCoords={false}
                    alt=""
                    plain
                    className={styles.historyBoard}
                  />
                  <span className={styles.historyText}>
                    <span className={styles.historyTitle}>
                      {entry.title?.trim() || 'Untitled position'}
                    </span>
                    <span className={styles.historyMeta}>
                      {SEEN.format(entry.lastActiveAt)}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.hint}>
          Positions you open in the editor appear here.
        </p>
      )}
      <div className={styles.actions}>
        <span className={styles.status} role="status">
          {chosen.size ? `${chosen.size} selected` : ''}
        </span>
        <button
          type="button"
          className={styles.primary}
          disabled={!chosen.size}
          onClick={add}
        >
          <Plus aria-hidden="true" />
          {chosen.size > 1 ? `Add ${chosen.size} diagrams` : 'Add diagram'}
        </button>
      </div>
    </ModalShell>
  );
}
