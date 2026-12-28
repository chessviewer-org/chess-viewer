import { useState } from 'react';

import { t, tCount } from '@/lib/language/translate';
import { saveBlob } from '@/lib/platform/saveBlob';
import { sanitizeEntries } from '@/modules/history/store/historySanitize';

const MAX_IMPORT_BYTES = 64 * 1024 * 1024;

interface Params<T extends { id: number }> {
  entries: readonly T[];
  selectedIds: ReadonlySet<number>;
  onImport: (entries: ReturnType<typeof sanitizeEntries>) => void;
}

export function useHistoryTransfer<T extends { id: number }>({
  entries,
  selectedIds,
  onImport
}: Params<T>) {
  const [statusMessage, setStatusMessage] = useState('');

  function exportHistory() {
    const exported =
      selectedIds.size > 0
        ? entries.filter((entry) => selectedIds.has(entry.id))
        : entries;
    const payload = {
      app: 'chessviewer-history',
      version: 1,
      entries: exported
    };
    saveBlob(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json'
      }),
      'chessviewer-history',
      'json'
    );
    setStatusMessage(
      t('Exported: {positions}.', {
        positions: tCount(
          '{count} position',
          '{count} positions',
          exported.length
        )
      })
    );
  }

  async function importHistoryFile(file: File) {
    if (file.size > MAX_IMPORT_BYTES) {
      setStatusMessage(t('History files can be up to 64 MB.'));
      return;
    }
    try {
      const data: unknown = JSON.parse(await file.text());
      const raw =
        !Array.isArray(data) &&
        data &&
        typeof data === 'object' &&
        'entries' in data
          ? data.entries
          : data;
      const imported = sanitizeEntries(raw);
      if (imported.length === 0) {
        setStatusMessage(t('No valid positions were found in that file.'));
        return;
      }
      onImport(imported);
      setStatusMessage(
        t('Imported: {positions}.', {
          positions: tCount(
            '{count} position',
            '{count} positions',
            imported.length
          )
        })
      );
    } catch {
      setStatusMessage(t('That file is not a valid history export.'));
    }
  }

  return { statusMessage, exportHistory, importHistoryFile };
}
