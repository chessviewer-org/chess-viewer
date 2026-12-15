import { useEffect, useState } from 'react';

import { Library, RotateCcw, Trash2 } from '@/assets/icons';
import type { LatexProject } from '@/pages/LatexPage/utils/latexProject';
import {
  deleteProject,
  type LibraryEntry,
  listProjects,
  storeProject
} from '@/pages/LatexPage/utils/projectLibrary';
import { ModalShell } from '@/shared/ui/Modal/ModalShell';

import styles from './styles/projects-dialog.module.scss';

const EDITED = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short'
});

type LoadState = 'loading' | 'ready' | 'failed';

interface Props {
  current: LatexProject;
  onOpen: (project: LatexProject) => void;
  onClose: () => void;
}

function projectName(project: LatexProject): string {
  return project.settings.title.trim() || 'Untitled project';
}

function diagramCount(project: LatexProject): string {
  const count = project.positions.length;
  return `${count} diagram${count === 1 ? '' : 's'}`;
}

export function ProjectsDialog({ current, onOpen, onClose }: Props) {
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [deleted, setDeleted] = useState<ReadonlySet<string>>(new Set());
  const [state, setState] = useState<LoadState>('loading');

  useEffect(() => {
    let active = true;
    listProjects().then(
      (list) => {
        if (!active) return;
        setEntries(list);
        setState('ready');
      },
      () => active && setState('failed')
    );
    return () => {
      active = false;
    };
  }, []);

  const toggleDeleted = (entry: LibraryEntry) => {
    const restoring = deleted.has(entry.id);
    const write = restoring
      ? storeProject(entry.project, entry.updatedAt)
      : deleteProject(entry.id);
    write.then(
      () =>
        setDeleted((ids) => {
          const next = new Set(ids);
          if (restoring) next.delete(entry.id);
          else next.add(entry.id);
          return next;
        }),
      () => setState('failed')
    );
  };

  const others = entries.filter((entry) => entry.id !== current.id);

  return (
    <ModalShell
      isOpen
      onClose={onClose}
      title="Projects"
      icon={Library}
      size="md"
    >
      <p className={styles.intro}>
        Every project is saved in this browser as you work. Open one to continue
        where you left off.
      </p>
      <ul className={styles.list} aria-label="Saved projects">
        <li className={styles.row} data-current>
          <div className={styles.details}>
            <span className={styles.name}>{projectName(current)}</span>
            <span className={styles.meta}>{diagramCount(current)}</span>
          </div>
          <span className={styles.badge}>Open now</span>
        </li>
        {others.map((entry) => {
          const isDeleted = deleted.has(entry.id);
          const name = projectName(entry.project);
          return (
            <li
              key={entry.id}
              className={styles.row}
              data-deleted={isDeleted || undefined}
            >
              <div className={styles.details}>
                <span className={styles.name}>{name}</span>
                <span className={styles.meta}>
                  {isDeleted
                    ? 'Deleted'
                    : `${diagramCount(entry.project)} · Edited ${EDITED.format(entry.updatedAt)}`}
                </span>
              </div>
              {!isDeleted && (
                <button
                  type="button"
                  className={styles.open}
                  onClick={() => onOpen(entry.project)}
                >
                  Open
                </button>
              )}
              <button
                type="button"
                className={styles.iconButton}
                aria-label={isDeleted ? `Restore ${name}` : `Delete ${name}`}
                title={isDeleted ? 'Restore' : 'Delete'}
                onClick={() => toggleDeleted(entry)}
              >
                {isDeleted ? (
                  <RotateCcw aria-hidden="true" />
                ) : (
                  <Trash2 aria-hidden="true" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {state === 'ready' && others.length === 0 && (
        <p className={styles.status}>
          No other projects yet. New starts one and keeps this project here.
        </p>
      )}
      {state === 'loading' && (
        <p className={styles.status} role="status">
          Loading projects…
        </p>
      )}
      {state === 'failed' && (
        <p className={styles.status} role="alert">
          Saved projects could not be read in this browser.
        </p>
      )}
    </ModalShell>
  );
}
