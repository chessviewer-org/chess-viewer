import { useMemo, useState } from 'react';

import { History, Plus } from '@/assets/icons';
import { t, tCount, tDate } from '@/lib/language/translate';
import type { ActiveHistoryEntry } from '@/lib/types';
import { createPosition } from '@/modules/latex/project/positions';
import { type StudioSettings } from '@/modules/latex/project/projectModel';
import { ModalShell } from '@/ui/Modal/ModalShell';
import { PaperBoard } from '@/views/latex/components/PaperBoard/PaperBoard';
import { boardPreviewPosition } from '@/views/latex/utils/boardPreview';

import styles from './styles/import-dialogs.module.scss';

const SEEN = { dateStyle: 'medium', timeStyle: 'short' } as const;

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
      title={t('Add from history')}
      icon={History}
    >
      {usable.length > 0 ? (
        <ul
          className={styles.historyList}
          aria-label={t('Positions in your history')}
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
                    alt=""
                    plain
                    className={styles.historyBoard}
                  />
                  <span className={styles.historyText}>
                    <span className={styles.historyTitle}>
                      {entry.title?.trim() || t('Untitled position')}
                    </span>
                    <span className={styles.historyMeta}>
                      {tDate(entry.lastActiveAt, SEEN)}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.hint}>
          {t('Positions you open in the editor appear here.')}
        </p>
      )}
      <div className={styles.actions}>
        <span className={styles.status} role="status">
          {chosen.size > 0 ? t('{count} selected', { count: chosen.size }) : ''}
        </span>
        <button
          type="button"
          className={styles.primary}
          disabled={chosen.size === 0}
          onClick={add}
        >
          <Plus aria-hidden="true" />
          {chosen.size > 1
            ? tCount('Add {count} diagram', 'Add {count} diagrams', chosen.size)
            : t('Add diagram')}
        </button>
      </div>
    </ModalShell>
  );
}
