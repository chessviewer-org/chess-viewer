import { type ChangeEvent, memo, useEffect, useRef, useState } from 'react';

import { CheckCircle2 } from '@/assets/icons';
import styles from '@/pages/SettingsPage/styles/data-management.module.scss';
import { useModal } from '@/shared/contexts/ModalContext';
import { logger } from '@/shared/utils/logger';
import { saveBlob } from '@/shared/utils/saveBlob';
import { forgetWorkspaceValues } from '@/shared/utils/workspaceStore';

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
  STORAGE_CATEGORIES.map((cat) => ({ ...cat, bytes: bytesForKeys(cat.keys) }));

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
      .catch(() => setMessage('History storage could not be read.'));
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
      label: 'Preferences and other',
      keys: [],
      bytes: otherBytes
    }
  ];

  const wipeHistory = async () => {
    await clearHistoryData();
    setHistoryBytes(0);
  };

  const confirmDanger = (title: string, text: string) =>
    showConfirm(title, text, 'danger');

  async function handleClearCategory(category: UsageRow) {
    const confirmed = await confirmDanger(
      `Clear ${category.label}`,
      `Remove all "${category.label}" data from this browser? This cannot be undone.`
    );
    if (!confirmed) return;
    if (category.id === 'board') await clearBoardEvaluations();
    if (category.id === 'history') await wipeHistory();
    removeKeys(category.keys);
    refreshUsage();
    setMessage(`${category.label} cleared. Refresh the page to see changes.`);
  }

  async function handleExportData() {
    const data = collectStoredValues();
    try {
      Object.assign(data, await loadHistoryBackup());
    } catch {
      void showAlert(
        'Export Failed',
        'Saved history could not be read. No backup was downloaded.',
        'danger'
      );
      return;
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json'
    });
    saveBlob(blob, 'chessviewer-data', 'json');
    setMessage('Data exported');
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (isBackupTooLarge(file)) {
      void showAlert(
        'Import Failed',
        'Backup files can be up to 64 MB.',
        'danger'
      );
      return;
    }
    const data = parseBackup(await file.text());
    if (!data) {
      void showAlert('Import Failed', 'Invalid backup file format.', 'danger');
      return;
    }
    try {
      await importHistoryBackup(data);
      refreshHistoryUsage();
    } catch {
      void showAlert(
        'Import Failed',
        'The history in this backup could not be saved.',
        'danger'
      );
      return;
    }
    restoreStoredValues(data);
    refreshUsage();
    setMessage('Data imported. Refresh the page to see all changes.');
    event.target.value = '';
  }

  async function handleClearHistory() {
    const confirmed = await confirmDanger(
      'Clear FEN History',
      'Delete all FEN history and archived positions from this browser? This cannot be undone.'
    );
    if (!confirmed) return;
    await wipeHistory();
    removeKeys(['favoriteFens', 'fen-history-skip-delete-confirm']);
    refreshUsage();
    setMessage('FEN history cleared.');
  }

  async function handleResetData() {
    const confirmed = await confirmDanger(
      'Reset Data',
      'Reset saved app data on this browser? This will delete all settings and history.'
    );
    if (!confirmed) return;
    await clearBoardEvaluations();
    await wipeHistory();
    removeKeys(STORAGE_KEYS);
    refreshUsage();
    setMessage('Data reset. Refresh the page to start clean.');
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
