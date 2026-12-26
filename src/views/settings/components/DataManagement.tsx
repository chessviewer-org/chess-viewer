import { type ChangeEvent, memo, useEffect, useRef, useState } from 'react';

import { CheckCircle2 } from '@/assets/icons';
import { t, tLabels } from '@/lib/language/translate';
import { logger } from '@/lib/platform/logger';
import { saveBlob } from '@/lib/platform/saveBlob';
import { forgetWorkspaceValues } from '@/lib/platform/workspaceStore';
import { useModal } from '@/ui/Modal/hooks/useModal';
import styles from '@/views/settings/styles/data-management.module.scss';

import { DataActions } from './data/DataActions';
import {
  bytesForKeys,
  clearBoardEvaluations,
  clearHistoryData,
  collectStoredValues,
  importHistoryBackup,
  isBackupTooLarge,
  loadEvaluationBytes,
  loadHistoryBackup,
  otherStoredBytes,
  parseBackup,
  restoreStoredValues,
  STORAGE_CATEGORIES,
  STORAGE_KEYS
} from './data/storageData';
import { StorageUsage, type UsageRow } from './data/StorageUsage';

const computeUsage = (): UsageRow[] =>
  tLabels(STORAGE_CATEGORIES).map((cat) => ({
    ...cat,
    bytes: bytesForKeys(cat.keys)
  }));

const removeKeys = (keys: readonly string[]) => {
  keys.forEach((key) => localStorage.removeItem(key));
  forgetWorkspaceValues(keys).catch((error: unknown) =>
    logger.error('Could not clear saved workspace values:', error)
  );
};

export const DataManagement = memo(function DataManagement() {
  const { showConfirm, showAlert } = useModal();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [historyBytes, setHistoryBytes] = useState(0);
  const [evaluationSize, setEvaluationSize] = useState(0);
  const [storedUsage, setStoredUsage] = useState(computeUsage);
  const [otherBytes, setOtherBytes] = useState(otherStoredBytes);

  const refreshHistoryUsage = () => {
    void loadHistoryBackup()
      .then((backup) =>
        setHistoryBytes(
          Object.values(backup).reduce((sum, raw) => sum + raw.length, 0)
        )
      )
      .catch(() => setMessage(t('History storage could not be read.')));
  };
  const refreshDatabaseUsage = () => {
    void loadEvaluationBytes().then(setEvaluationSize);
  };
  useEffect(() => {
    refreshHistoryUsage();
    refreshDatabaseUsage();
  }, []);

  const refreshUsage = () => {
    setStoredUsage(computeUsage());
    setOtherBytes(otherStoredBytes());
    refreshDatabaseUsage();
  };
  const usage: UsageRow[] = [
    ...storedUsage.map((cat) => ({
      ...cat,
      bytes:
        cat.bytes +
        (cat.id === 'history'
          ? historyBytes
          : cat.id === 'board'
            ? evaluationSize
            : 0)
    })),
    {
      id: 'other',
      label: t('LaTeX projects and other'),
      keys: [],
      bytes: otherBytes
    }
  ];

  const wipeHistory = async () => {
    await clearHistoryData();
    setHistoryBytes(0);
  };

  const reportFailure = (title: string, text: string) =>
    void showAlert(title, text, 'danger');

  const clearing = async (clear: () => Promise<void>) => {
    try {
      await clear();
      return true;
    } catch (error: unknown) {
      logger.error('Could not clear saved history:', error);
      reportFailure(
        t('Clear Failed'),
        t('Saved history could not be deleted. Nothing else was removed.')
      );
      return false;
    }
  };

  const confirmDanger = (title: string, text: string) =>
    showConfirm(title, text, 'danger');

  async function handleClearCategory(category: UsageRow) {
    const confirmed = await confirmDanger(
      t('Clear {name}', { name: category.label }),
      t('Remove all "{name}" data from this browser? This cannot be undone.', {
        name: category.label
      })
    );
    if (!confirmed) return;
    if (category.id === 'history' && !(await clearing(wipeHistory))) return;
    if (category.id === 'board') await clearBoardEvaluations();
    removeKeys(category.keys);
    refreshUsage();
    setMessage(
      t('{name} cleared. Refresh the page to see changes.', {
        name: category.label
      })
    );
  }

  async function handleExportData() {
    const data = collectStoredValues();
    try {
      Object.assign(data, await loadHistoryBackup());
    } catch {
      reportFailure(
        t('Export Failed'),
        t('Saved history could not be read. No backup was downloaded.')
      );
      return;
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json'
    });
    saveBlob(blob, 'chessviewer-data', 'json');
    setMessage(t('Data exported'));
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    if (isBackupTooLarge(file)) {
      reportFailure(t('Import Failed'), t('Backup files can be up to 64 MB.'));
      return;
    }
    const data = parseBackup(await file.text());
    if (!data) {
      reportFailure(t('Import Failed'), t('Invalid backup file format.'));
      return;
    }
    try {
      await importHistoryBackup(data);
      refreshHistoryUsage();
    } catch {
      reportFailure(
        t('Import Failed'),
        t('The history in this backup could not be saved.')
      );
      return;
    }
    try {
      restoreStoredValues(data);
    } catch {
      reportFailure(
        t('Import Failed'),
        t(
          'The history was imported, but this browser has no room for the settings in this backup.'
        )
      );
      return;
    } finally {
      refreshUsage();
    }
    setMessage(t('Data imported. Refresh the page to see all changes.'));
  }

  async function handleClearHistory() {
    const confirmed = await confirmDanger(
      t('Clear FEN History'),
      t(
        'Delete all FEN history and archived positions from this browser? This cannot be undone.'
      )
    );
    if (!confirmed || !(await clearing(wipeHistory))) return;
    removeKeys(['fen-history-skip-delete-confirm']);
    refreshUsage();
    setMessage(t('FEN history cleared.'));
  }

  async function handleResetData() {
    const confirmed = await confirmDanger(
      t('Reset Data'),
      t(
        'Reset saved app data on this browser? This will delete all settings and history.'
      )
    );
    if (!confirmed || !(await clearing(wipeHistory))) return;
    await clearBoardEvaluations();
    removeKeys(STORAGE_KEYS);
    refreshUsage();
    setMessage(t('Data reset. Refresh the page to start clean.'));
  }

  return (
    <div className={styles.root}>
      <StorageUsage
        usage={usage}
        onClear={(category) => void handleClearCategory(category)}
      />

      <DataActions
        onExport={handleExportData}
        onChooseFile={() => fileInputRef.current?.click()}
        onClearHistory={handleClearHistory}
        onReset={handleResetData}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className={styles.fileInput}
      />

      {message && (
        <div aria-live="polite" className={styles.status}>
          <CheckCircle2 className={styles.statusIcon} aria-hidden="true" />
          {message}
        </div>
      )}
    </div>
  );
});

DataManagement.displayName = 'DataManagement';
