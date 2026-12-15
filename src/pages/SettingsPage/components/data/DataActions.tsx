import { Clock, Download, RotateCcw, Upload } from '@/assets/icons';
import styles from '@/pages/SettingsPage/styles/data-actions.module.scss';

import { DataRow } from './DataRow';

interface Props {
  onExport: () => void;
  onChooseFile: () => void;
  onClearHistory: () => void;
  onReset: () => void;
}

export function DataActions({
  onExport,
  onChooseFile,
  onClearHistory,
  onReset
}: Props) {
  return (
    <div className={styles.root}>
      <DataRow
        icon={Download}
        title="Export Data"
        description="Download a JSON backup of your boards, history, and preferences from this browser."
        actionLabel="Export"
        onAction={onExport}
        variant="primary"
      />
      <DataRow
        icon={Upload}
        title="Import Data"
        description="Restore from a previously exported backup file. Imported history is merged with what is already saved."
        actionLabel="Choose File"
        onAction={onChooseFile}
        variant="neutral"
      />
      <DataRow
        icon={Clock}
        title="Clear FEN History"
        description="Delete all saved FEN positions, favorites, and archive from this browser. Cannot be undone."
        actionLabel="Clear History"
        onAction={onClearHistory}
        variant="danger"
      />
      <DataRow
        icon={RotateCcw}
        title="Reset All Data"
        description="Clear all ChessViewer data stored in this browser. This cannot be undone."
        actionLabel="Reset"
        onAction={onReset}
        variant="danger"
      />
    </div>
  );
}
