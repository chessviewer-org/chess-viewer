import type React from 'react';
import { memo, useMemo, useRef, useState } from 'react';

import { Trash2, Upload } from '@/assets/icons';
import { getPositionKey } from '@/modules/history/store/historySnapshot';
import { PageAction, PageHeader } from '@/ui/PageHeader/PageHeader';
import styles from '@/views/advancedFen/styles/positions-tab.module.scss';
import { positionRowSpans } from '@/views/advancedFen/utils/positionModel';

import { PositionCard } from './PositionCard';

interface PositionsTabProps {
  fens: string[];
  fenErrors: Record<number, string>;
  duplicateWarning: number | null;
  favorites: ReadonlySet<string>;
  pastedIndex: number | null;
  onUpdateFen: (index: number, value: string) => void;
  onRemoveFen: (index: number) => void;
  onToggleFavorite: (fen: string) => void;
  onPasteFEN: (index: number) => void;
  onImportFile: (file: File) => void;
  onClear: () => void;
}

export const PositionsTab = memo(function PositionsTab({
  fens,
  fenErrors,
  duplicateWarning,
  favorites,
  pastedIndex,
  onUpdateFen,
  onRemoveFen,
  onToggleFavorite,
  onPasteFEN,
  onImportFile,
  onClear
}: PositionsTabProps): React.JSX.Element {
  const fileRef = useRef<HTMLInputElement>(null);
  const [clearArmed, setClearArmed] = useState(false);
  const slots = useMemo(() => {
    const spans = positionRowSpans(fens);
    return fens.map((fen, index) => ({
      fen,
      index,
      id: `fen-slot-${index}`,
      wide: spans[index] === true
    }));
  }, [fens]);
  const filled = fens.filter((fen) => fen.trim()).length;
  const invalid = Object.keys(fenErrors).length;

  return (
    <>
      <PageHeader
        title="Batch Export"
        actions={
          <>
            <PageAction
              icon={<Upload aria-hidden="true" />}
              label="Import"
              aria-label="Import a Popeye or FEN file"
              onClick={() => fileRef.current?.click()}
            />
            <PageAction
              icon={<Trash2 aria-hidden="true" />}
              label={clearArmed ? 'Confirm clear' : 'Clear all'}
              danger={clearArmed}
              disabled={filled === 0}
              onBlur={() => setClearArmed(false)}
              onClick={() => {
                if (clearArmed) onClear();
                setClearArmed(!clearArmed);
              }}
            />
            <input
              ref={fileRef}
              type="file"
              accept=".inp,.txt,.fen"
              hidden
              aria-label="Popeye or FEN file"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) onImportFile(file);
                event.currentTarget.value = '';
              }}
            />
          </>
        }
      />
      <p className={styles.counts} role="status">
        {filled - invalid} valid
        {invalid > 0 && (
          <span className={styles.countsInvalid}> · {invalid} invalid</span>
        )}
      </p>
      <div className={styles.rows}>
        {slots.map(({ fen, index, id, wide }) => (
          <PositionCard
            key={id}
            fen={fen}
            index={index}
            wide={wide}
            error={fenErrors[index]}
            duplicate={duplicateWarning === index}
            favorite={favorites.has(getPositionKey(fen))}
            pasted={pastedIndex === index}
            removable={fen.trim() !== ''}
            onUpdateFen={onUpdateFen}
            onRemoveFen={onRemoveFen}
            onToggleFavorite={onToggleFavorite}
            onPasteFEN={onPasteFEN}
          />
        ))}
      </div>
    </>
  );
});

PositionsTab.displayName = 'PositionsTab';
