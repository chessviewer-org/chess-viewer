import { Clock, Download, RotateCcw, Upload } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/views/settings/styles/data-actions.module.scss';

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
        title={t('Export Data')}
        description={t(
          'Download a JSON backup of your boards, history, and preferences from this browser.'
        )}
        actionLabel={t('Export')}
        onAction={onExport}
        variant="primary"
      />
      <DataRow
        icon={Upload}
        title={t('Import Data')}
        description={t(
          'Restore from a previously exported backup file. Imported history is merged with what is already saved.'
        )}
        actionLabel={t('Choose File')}
        onAction={onChooseFile}
        variant="neutral"
      />
      <DataRow
        icon={Clock}
        title={t('Clear FEN History')}
        description={t(
          'Delete all saved FEN positions, favorites, and archive from this browser. Cannot be undone.'
        )}
        actionLabel={t('Clear History')}
        onAction={onClearHistory}
        variant="danger"
      />
      <DataRow
        icon={RotateCcw}
        title={t('Reset All Data')}
        description={t(
          'Clear all ChessViewer data stored in this browser. This cannot be undone.'
        )}
        actionLabel={t('Reset')}
        onAction={onReset}
        variant="danger"
      />
    </div>
  );
}
